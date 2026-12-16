const MAX_PERCENT = 99.9999;

// Persen berpresisi penuh dari harga akhir yang diketik admin; 0 berarti tanpa diskon.
export const percentFromFinalPrice = (base: number, finalPrice: number): number => {
  if (!(base > 0) || !(finalPrice < base)) return 0;
  const percent = (1 - Math.max(finalPrice, 0) / base) * 100;
  return Math.min(MAX_PERCENT, percent);
};

// Rumus yang sama dengan finalPrice di backend (utils/pricing.util.js).
export const finalFromPercent = (base: number, percent: number): number => {
  if (!(base > 0) || !(percent > 0 && percent < 100)) return base;
  return Math.max(1, Math.round((base * (100 - percent)) / 100));
};
