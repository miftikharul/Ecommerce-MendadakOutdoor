import { formatRupiah } from '@/lib/format';

interface PriceDisplayProps {
  finalPrice: number;
  originalPrice?: number;
  discountPercent?: number | null;
  size?: 'sm' | 'lg';
}

// Harga akhir, dengan harga asli dicoret dan badge persen bila produk sedang diskon.
export default function PriceDisplay({
  finalPrice,
  originalPrice,
  discountPercent,
  size = 'sm',
}: PriceDisplayProps) {
  const hasDiscount = originalPrice !== undefined && originalPrice > finalPrice;
  const percent = discountPercent ? Math.round(discountPercent) : 0;

  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <span
        className={`font-mono font-black text-orange-400 ${size === 'lg' ? 'text-2xl' : 'text-sm'}`}
      >
        {formatRupiah(finalPrice)}
      </span>

      {hasDiscount && (
        <>
          <span className={`font-mono text-slate-500 line-through ${size === 'lg' ? 'text-sm' : 'text-[11px]'}`}>
            {formatRupiah(originalPrice)}
          </span>
          {percent > 0 && (
            <span className="rounded-md bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
              -{percent}%
            </span>
          )}
        </>
      )}
    </div>
  );
}
