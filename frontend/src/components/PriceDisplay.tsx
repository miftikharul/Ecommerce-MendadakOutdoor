import { formatRupiah } from '@/lib/format';

interface PriceDisplayProps {
  finalPrice: number;
  // Harga termahal varian; bila berbeda, harga tampil sebagai rentang.
  maxPrice?: number;
  originalPrice?: number;
  size?: 'sm' | 'lg';
}

export default function PriceDisplay({ finalPrice, maxPrice, originalPrice, size = 'sm' }: PriceDisplayProps) {
  const isRange = maxPrice !== undefined && maxPrice > finalPrice;
  const hasDiscount = !isRange && originalPrice !== undefined && originalPrice > finalPrice;
  const large = size === 'lg';

  return (
    <p className="flex flex-wrap items-baseline gap-x-2.5 tabular-nums">
      <span className={`font-extrabold ${large ? 'text-3xl' : isRange ? 'text-base sm:text-lg' : 'text-lg sm:text-xl'}`}>
        {formatRupiah(finalPrice)}
        {isRange && ` sampai ${formatRupiah(maxPrice)}`}
      </span>
      {hasDiscount && (
        <s className={`text-ink-soft ${large ? 'text-lg' : 'text-sm'}`}>
          <span className="sr-only">harga awal </span>
          {formatRupiah(originalPrice)}
        </s>
      )}
    </p>
  );
}
