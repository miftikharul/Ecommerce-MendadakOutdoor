// Satu-satunya tempat perhitungan harga: frontend hanya menampilkan hasilnya.
const finalPrice = (basePrice, discountPercent) => {
  const percent = Number(discountPercent);
  if (!(basePrice > 0) || !(percent > 0 && percent < 100)) return basePrice;
  return Math.max(1, Math.round((basePrice * (100 - percent)) / 100));
};

const decorateProduct = (product) => {
  const variants = [...(product.variants || [])]
    .sort((a, b) => (a.sortOrder - b.sortOrder) || a.name.localeCompare(b.name))
    .map((variant) => {
      const unitPrice = variant.price ?? product.price;
      return {
        ...variant,
        unitPrice,
        finalPrice: finalPrice(unitPrice, product.discountPercent),
        unitWeight: variant.weight ?? product.weight,
      };
    });

  const hasVariants = variants.length > 0;
  const baseFinalPrice = finalPrice(product.price, product.discountPercent);
  const prices = hasVariants ? variants.map((v) => v.finalPrice) : [baseFinalPrice];

  return {
    ...product,
    variants,
    hasVariants,
    finalPrice: baseFinalPrice,
    minFinalPrice: Math.min(...prices),
    maxFinalPrice: Math.max(...prices),
    totalStock: hasVariants ? variants.reduce((sum, v) => sum + v.stock, 0) : product.stock,
  };
};

module.exports = { finalPrice, decorateProduct };
