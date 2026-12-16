const sharp = require('sharp');
const path = require('path');
const { prisma } = require('../config/env');
const { uploadDir, MAX_PRODUCT_IMAGES } = require('../middlewares/upload.middleware');
const { decorateProduct } = require('../utils/pricing.util');
const { InputError, parseVariantsField, parseDiscountField } = require('../schemas/product.schema');

const PRODUCT_INCLUDE = { category: true, brand: true, variants: true };

class ConflictError extends Error {}

const processUploadedImages = async (files) => {
  if (!Array.isArray(files) || files.length === 0) {
    return [];
  }

  const savedImages = [];
  const filesToProcess = files.slice(0, MAX_PRODUCT_IMAGES);

  for (let i = 0; i < filesToProcess.length; i++) {
    const file = filesToProcess[i];
    const filename = `product-${Date.now()}-${i}-${Math.round(Math.random() * 1000)}.webp`;
    const outputPath = path.join(uploadDir, filename);

    await sharp(file.buffer)
      .resize(800, 800, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(outputPath);

    savedImages.push(`/uploads/${filename}`);
  }

  return savedImages;
};

// Mengubah galat input atau konflik menjadi respons HTTP; mengembalikan false bila galatnya tidak dikenal.
const respondKnownError = (error, res) => {
  if (error instanceof InputError) {
    res.status(400).json({ success: false, error: error.message });
    return true;
  }
  if (error instanceof ConflictError) {
    res.status(409).json({ success: false, error: error.message });
    return true;
  }
  if (error.code === 'P2002') {
    res.status(400).json({ success: false, error: 'Nama varian tidak boleh kembar dalam satu produk.' });
    return true;
  }
  return false;
};

const variantData = (variant, index) => ({
  name: variant.name,
  price: variant.price,
  weight: variant.weight,
  stock: variant.stock,
  sortOrder: index,
});

// Menyamakan varian di database dengan daftar dari admin: id ada = ubah, tanpa id = buat, hilang = hapus.
const syncVariants = async (tx, productId, inputs) => {
  const existing = await tx.productVariant.findMany({
    where: { productId },
    include: { _count: { select: { orderItems: true } } },
  });
  const existingById = new Map(existing.map((variant) => [variant.id, variant]));
  const keptIds = new Set(inputs.filter((variant) => variant.id).map((variant) => variant.id));

  for (const variant of inputs) {
    if (variant.id && !existingById.has(variant.id)) {
      throw new InputError('Varian yang diubah tidak ditemukan pada produk ini.');
    }
  }

  for (const variant of existing) {
    if (keptIds.has(variant.id)) continue;
    if (variant._count.orderItems > 0) {
      throw new ConflictError(`Varian "${variant.name}" sudah pernah dipesan. Ubah stoknya menjadi 0 saja.`);
    }
    await tx.productVariant.delete({ where: { id: variant.id } });
  }

  for (const [index, variant] of inputs.entries()) {
    if (variant.id) {
      await tx.productVariant.update({ where: { id: variant.id }, data: variantData(variant, index) });
    } else {
      await tx.productVariant.create({ data: { productId, ...variantData(variant, index) } });
    }
  }
};

const getProducts = async (req, res) => {
  try {
    const products = await prisma.product.findMany({
      include: PRODUCT_INCLUDE,
      orderBy: { createdAt: 'desc' }
    });
    res.json(products.map(decorateProduct));
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({ error: 'Gagal memuat daftar produk.' });
  }
};

const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await prisma.product.findUnique({
      where: { id },
      include: PRODUCT_INCLUDE
    });
    if (!product) return res.status(404).json({ error: 'Produk tidak ditemukan.' });
    res.json(decorateProduct(product));
  } catch (error) {
    console.error('Get product detail error:', error);
    res.status(500).json({ error: 'Gagal mengambil detail produk.' });
  }
};

const createProduct = async (req, res) => {
  try {
    const { name, description, price, stock, weight, variant, categoryId, brandId } = req.body;
    const variants = parseVariantsField(req.body.variants) || [];
    const discountPercent = parseDiscountField(req.body.discountPercent);
    const savedImages = await processUploadedImages(req.files);

    const newProduct = await prisma.product.create({
      data: {
        name: name || 'Produk Tanpa Nama',
        description: description || '-',
        price: parseInt(price) || 0,
        stock: parseInt(stock) || 0,
        weight: parseFloat(weight) || 1000,
        variant: variant || 'Standard',
        discountPercent: discountPercent ?? null,
        image: savedImages[0] || null,
        images: savedImages,
        categoryId: (categoryId && categoryId !== '') ? categoryId : null,
        brandId: (brandId && brandId !== '') ? brandId : null,
        variants: { create: variants.map(variantData) }
      },
      include: PRODUCT_INCLUDE
    });

    res.status(201).json({ success: true, message: 'Produk berhasil ditambahkan!', product: decorateProduct(newProduct) });
  } catch (error) {
    if (respondKnownError(error, res)) return;
    console.error('Create product error:', error);
    res.status(500).json({ success: false, error: 'Gagal menambahkan produk.' });
  }
};

const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, price, stock, weight, variant, categoryId, brandId } = req.body;
    const variants = parseVariantsField(req.body.variants);
    const discountPercent = parseDiscountField(req.body.discountPercent);

    const existingProduct = await prisma.product.findUnique({ where: { id } });
    if (!existingProduct) {
      return res.status(404).json({ success: false, error: 'Produk tidak ditemukan.' });
    }

    const updateData = {
      name: name || undefined,
      description: description || undefined,
      price: price ? parseInt(price) : undefined,
      stock: stock ? parseInt(stock) : undefined,
      weight: weight ? parseFloat(weight) : undefined,
      variant: variant || undefined,
      discountPercent,
      categoryId: (categoryId && categoryId !== '') ? categoryId : null,
      brandId: (brandId && brandId !== '') ? brandId : null
    };

    if (req.files && req.files.length > 0) {
      const savedImages = await processUploadedImages(req.files);
      updateData.image = savedImages[0] || existingProduct.image || null;
      updateData.images = savedImages;
    } else {
      updateData.images = Array.isArray(existingProduct.images) && existingProduct.images.length > 0
        ? existingProduct.images
        : existingProduct.image
          ? [existingProduct.image]
          : [];
    }

    const updatedProduct = await prisma.$transaction(async (tx) => {
      if (variants !== undefined) {
        await syncVariants(tx, id, variants);
      }
      return tx.product.update({
        where: { id },
        data: updateData,
        include: PRODUCT_INCLUDE
      });
    });

    res.json({ success: true, message: 'Produk berhasil diperbarui!', product: decorateProduct(updatedProduct) });
  } catch (error) {
    if (respondKnownError(error, res)) return;
    console.error('Update product error:', error);
    res.status(500).json({ success: false, error: 'Gagal memperbarui produk.' });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.product.delete({ where: { id } });
    res.json({ message: 'Produk berhasil dihapus!' });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({ error: 'Gagal menghapus produk.' });
  }
};

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct
};
