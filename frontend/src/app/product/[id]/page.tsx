'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import Link from 'next/link';
import { ShoppingBag, Heart, ArrowLeft, ShieldCheck, Truck, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { API_URL } from '@/lib/api';
import type { ProductVariant } from '@/types';
import Lightbox from '@/components/Lightbox';
import PriceDisplay from '@/components/PriceDisplay';
import { useWhatsAppProduct } from '@/context/SiteSettingsContext';

interface ProductDetail {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  stock?: number | null;
  weight?: number | null;
  image?: string | null;
  images?: string[] | null;
  variant?: string | null;
  discountPercent?: number | null;
  finalPrice?: number;
  variants?: ProductVariant[];
  category?: { name?: string } | string | null;
}

interface ProductApiResponse {
  success?: boolean;
  id?: string;
  data?: ProductDetail;
}

const resolveImageUrl = (src?: string | null) => {
  if (!src) return '';
  return src.startsWith('http') ? src : `${API_URL}${src}`;
};

function ProductDetailContent({ productId }: { productId: string }) {
  const router = useRouter();

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [quantity, setQuantity] = useState<number>(1);
  const [selectedVariant, setSelectedVariant] = useState<string>('');
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [activeImageIndex, setActiveImageIndex] = useState<number>(0);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [lightboxOpen, setLightboxOpen] = useState<boolean>(false);

  const { addToCart } = useCart();
  const { toggleWishlist, isWishlisted } = useWishlist();
  useWhatsAppProduct(product?.name);

  useEffect(() => {
    if (!productId) return;

    let active = true;

    fetch(`${API_URL}/api/products/${productId}`)
      .then((res) => res.json())
      .then((raw: ProductApiResponse & ProductDetail) => {
        if (!active) return;

        const productData = raw.data || (raw.id ? raw : null);
        if (productData && productData.id) {
          setProduct(productData);

          const normalizedVariants: string[] =
            typeof productData.variant === 'string' && productData.variant.trim() !== ''
              ? [productData.variant.trim()]
              : [];

          setSelectedVariant(normalizedVariants[0] || 'Standard');

          // Varian pertama yang masih ada stoknya terpilih otomatis.
          const initialVariant =
            (productData.variants ?? []).find((variant) => variant.stock > 0) ?? productData.variants?.[0];
          setSelectedVariantId(initialVariant?.id ?? '');
        } else {
          setProduct(null);
        }

        setActiveImageIndex(0);
        setBrokenImages({});
        setQuantity(1);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        console.error('Gagal mengambil detail produk:', err);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [productId]);

  const galleryImages = useMemo(() => {
    if (!product) return [] as string[];
    const rawList: string[] = [];

    if (Array.isArray(product.images)) {
      rawList.push(...product.images.filter((img): img is string => Boolean(img)));
    }
    if (typeof product.image === 'string' && product.image.trim() !== '') {
      rawList.push(product.image.trim());
    }

    const resolved = rawList
      .map((img) => resolveImageUrl(img))
      .filter((url) => url !== '' && !brokenImages[url]);

    return Array.from(new Set(resolved));
  }, [product, brokenImages]);

  const variants = useMemo(() => {
    if (!product) return [] as string[];
    if (typeof product.variant === 'string' && product.variant.trim() !== '') {
      return [product.variant.trim()];
    }
    return [];
  }, [product]);

  if (loading) {
    return (
      <div className="text-center py-20 text-xs text-slate-500 font-medium">
        Memuat detail produk...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-8 py-16 text-center space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Produk Tidak Ditemukan</h2>
        <p className="text-xs text-slate-500">Produk yang kamu cari mungkin sudah dihapus atau tidak tersedia.</p>
        <Link href="/" className="inline-flex items-center space-x-2 bg-white text-slate-900 px-5 py-2.5 rounded-xl text-xs font-bold hover:bg-orange-600 transition border border-gray-200">
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Katalog</span>
        </Link>
      </div>
    );
  }

  const categoryLabel =
    typeof product.category === 'object' && product.category !== null
      ? product.category.name || 'Kategori'
      : product.category || 'Kategori';

  const productVariants = product.variants ?? [];
  const hasProductVariants = productVariants.length > 0;
  const chosenProductVariant = hasProductVariants
    ? (productVariants.find((variant) => variant.id === selectedVariantId) ?? null)
    : null;
  const unitFinalPrice = chosenProductVariant
    ? chosenProductVariant.finalPrice
    : (product.finalPrice ?? product.price);
  const unitOriginalPrice = chosenProductVariant ? chosenProductVariant.unitPrice : product.price;
  const availableStock = chosenProductVariant
    ? chosenProductVariant.stock
    : hasProductVariants
      ? 0
      : product.stock;

  const hasNumericStock = typeof availableStock === 'number';
  const maxStock = typeof availableStock === 'number' ? Math.max(0, availableStock) : Infinity;
  const isOutOfStock = hasNumericStock && maxStock <= 0;
  const activeImageUrl = galleryImages[activeImageIndex] || galleryImages[0] || '';

  const handleIncreaseQty = () => {
    setQuantity((prev) => {
      if (hasNumericStock) {
        return Math.min(prev + 1, Math.max(1, maxStock));
      }
      return prev + 1;
    });
  };

  const handleDecreaseQty = () => {
    setQuantity((prev) => Math.max(1, prev - 1));
  };

  const handleAddToCart = () => {
    if (isOutOfStock) {
      toast.error('Stok produk sedang habis.');
      return;
    }

    const safeQty: number = hasNumericStock ? Math.min(quantity, maxStock) : quantity;
    const finalQty: number = Number(safeQty) || 1;
    const chosenVariant: string =
      chosenProductVariant?.name || selectedVariant || product.variant || 'Standard';
    const finalPrice: number = Number(unitFinalPrice) || 0;
    const baseWeight = chosenProductVariant ? chosenProductVariant.unitWeight : product.weight;
    const finalWeight: number =
      typeof baseWeight === 'number' && !Number.isNaN(baseWeight) ? baseWeight : 1000;

    addToCart(
      {
        id: product.id,
        name: product.name,
        price: finalPrice,
        weight: finalWeight,
        image: activeImageUrl,
        variant: chosenVariant,
        variantId: chosenProductVariant?.id,
      },
      finalQty,
      chosenVariant
    );

    toast.success(`Berhasil menambahkan ${finalQty}x ${product.name} ke keranjang!`);
  };

  return (
    <div className="max-w-7xl mx-auto px-8 py-8 space-y-6">
      {lightboxOpen && galleryImages.length > 0 && (
        <Lightbox
          images={galleryImages}
          index={Math.min(activeImageIndex, galleryImages.length - 1)}
          alt={product.name}
          onClose={() => setLightboxOpen(false)}
          onIndexChange={setActiveImageIndex}
        />
      )}

      <div className="text-xs text-slate-500 flex items-center space-x-2">
        <Link href="/" className="hover:text-orange-600 transition">Katalog</Link>
        <span>/</span>
        <span className="text-slate-500">{categoryLabel}</span>
        <span>/</span>
        <span className="font-bold text-slate-800 line-clamp-1">{product.name}</span>
      </div>

      <button
        onClick={() => router.back()}
        className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-500 hover:text-orange-600 transition cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Kembali</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start bg-white p-8 rounded-3xl border border-gray-200 shadow-sm">
        <div className="space-y-3">
          <div className="bg-gray-50 rounded-2xl border border-gray-200 h-80 sm:h-96 flex items-center justify-center relative overflow-hidden">
            <button
              onClick={() => toggleWishlist(product)}
              className="absolute top-4 right-4 w-9 h-9 bg-white/95 backdrop-blur rounded-full flex items-center justify-center shadow-sm hover:scale-105 transition cursor-pointer z-10 border border-gray-300"
              title="Simpan ke Wishlist"
            >
              <Heart className={`w-4 h-4 ${isWishlisted(product.id) ? 'text-red-500 fill-current' : 'text-slate-600 hover:text-red-400'}`} />
            </button>

            {activeImageUrl ? (
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label="Perbesar foto"
                className="w-full h-full cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
              >
                <img
                  src={activeImageUrl}
                  alt={`${product.name} - foto ${activeImageIndex + 1}`}
                  onError={() =>
                    setBrokenImages((prev) => ({ ...prev, [activeImageUrl]: true }))
                  }
                  className="w-full h-full object-cover"
                />
              </button>
            ) : (
              <div className="text-slate-500 text-xs font-medium">[ Tanpa Foto Produk ]</div>
            )}
          </div>

          {galleryImages.length > 1 && (
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
              {galleryImages.map((imgUrl, idx) => (
                <button
                  key={imgUrl}
                  type="button"
                  onClick={() => setActiveImageIndex(idx)}
                  className={`w-16 h-16 rounded-xl overflow-hidden border transition shrink-0 cursor-pointer ${
                    activeImageIndex === idx
                      ? 'border-orange-500 ring-2 ring-orange-500/30'
                      : 'border-gray-200 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${product.name} thumbnail ${idx + 1}`}
                    onError={() =>
                      setBrokenImages((prev) => ({ ...prev, [imgUrl]: true }))
                    }
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div>
            <span className="text-xs font-bold text-orange-600 uppercase tracking-wider">
              {categoryLabel}
            </span>
            <h1 className="text-xl font-black text-slate-900 mt-1 leading-snug">{product.name}</h1>
          </div>

          <div className="bg-gray-50 p-4 rounded-2xl border border-gray-200">
            <PriceDisplay
              size="lg"
              finalPrice={unitFinalPrice}
              originalPrice={unitOriginalPrice}
              discountPercent={product.discountPercent}
            />
          </div>

          <div className="space-y-2 text-xs text-slate-600 leading-relaxed border-t border-b border-gray-200 py-4">
            <h3 className="font-bold text-slate-900">Deskripsi Perlengkapan:</h3>
            <p>{product.description || 'Peralatan outdoor kualitas premium standar pendakian gunung & camping.'}</p>
          </div>

          {hasProductVariants && (
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-900 block">Pilih Varian:</span>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Pilih varian">
                {productVariants.map((variant) => {
                  const soldOut = variant.stock <= 0;
                  const selected = selectedVariantId === variant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={soldOut}
                      onClick={() => {
                        setSelectedVariantId(variant.id);
                        setQuantity(1);
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition border ${
                        soldOut
                          ? 'bg-gray-50 border-gray-200 text-slate-400 line-through cursor-not-allowed'
                          : selected
                            ? 'bg-orange-600 text-slate-900 border-orange-500 cursor-pointer'
                            : 'bg-gray-50 border-gray-200 text-slate-600 hover:bg-gray-100 cursor-pointer'
                      }`}
                    >
                      {variant.name}
                      {soldOut && <span className="sr-only"> (habis)</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {!hasProductVariants && variants.length > 0 && (
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-900 block">Pilih Varian / Tipe:</label>
              <div className="flex flex-wrap gap-2">
                {variants.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setSelectedVariant(v)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition border cursor-pointer ${
                      selectedVariant === v
                        ? 'bg-orange-600 text-slate-900 border-orange-500'
                        : 'bg-gray-50 border-gray-200 text-slate-600 hover:bg-gray-100'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="text-xs text-slate-600 font-medium">
            Stok Tersedia:{' '}
            <strong className={`font-bold ${isOutOfStock ? 'text-red-400' : 'text-slate-900'}`}>
              {hasNumericStock ? `${maxStock} unit` : 'Tersedia'}
            </strong>
          </div>

          <div className="space-y-4 pt-2">
            <div className="flex items-center space-x-4">
              <span className="text-xs font-bold text-slate-900">Jumlah:</span>
              <div className="flex items-center border border-gray-300 rounded-xl px-3 py-1.5 bg-gray-50">
                <button
                  type="button"
                  onClick={handleDecreaseQty}
                  disabled={isOutOfStock || quantity <= 1}
                  className="px-2 font-bold text-slate-600 hover:text-orange-600 disabled:opacity-40 text-xs cursor-pointer"
                >
                  -
                </button>
                <span className="px-3 text-xs font-bold font-mono text-slate-900">{isOutOfStock ? 0 : quantity}</span>
                <button
                  type="button"
                  onClick={handleIncreaseQty}
                  disabled={isOutOfStock || (hasNumericStock && quantity >= maxStock)}
                  className="px-2 font-bold text-slate-600 hover:text-orange-600 disabled:opacity-40 text-xs cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={isOutOfStock}
                className="flex-1 bg-orange-600 text-slate-900 py-3.5 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 hover:bg-orange-500 disabled:bg-gray-200 disabled:text-gray-500 transition shadow-md cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{isOutOfStock ? 'Stok Habis' : 'Tambah ke Keranjang'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-4 text-[11px] text-slate-500 text-center border-t border-gray-200">
            <div className="flex flex-col items-center space-y-1">
              <ShieldCheck className="w-4 h-4 text-orange-600" />
              <span>Garansi Resmi</span>
            </div>
            <div className="flex flex-col items-center space-y-1">
              <Truck className="w-4 h-4 text-orange-600" />
              <span>Kirim Cepat</span>
            </div>
            <div className="flex flex-col items-center space-y-1">
              <RotateCcw className="w-4 h-4 text-orange-600" />
              <span>100% Original</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProductDetailRoute() {
  const params = useParams();

  const productId =
    typeof params?.id === 'string'
      ? params.id
      : Array.isArray(params?.id)
        ? params.id[0]
        : '';

  return (
    <ProductDetailContent
      key={productId}
      productId={productId}
    />
  );
}

export default function ProductDetailPage() {
  return (
    <main className="min-h-screen bg-white text-slate-800 flex flex-col justify-between">
      <div>
        <Navbar />

        <Suspense
          fallback={
            <div className="text-center py-20 text-xs text-slate-500">
              Memuat produk...
            </div>
          }
        >
          <ProductDetailRoute />
        </Suspense>
      </div>

      <Footer />
    </main>
  );
}
