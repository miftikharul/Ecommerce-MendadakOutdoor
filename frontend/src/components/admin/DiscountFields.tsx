'use client';

import { useState } from 'react';
import { finalFromPercent, percentFromFinalPrice } from '@/lib/discount';

interface DiscountFieldsProps {
  price: string;
  discountPercent: string;
  onChange: (percent: string) => void;
}

const inputClass = 'w-full bg-gray-50 p-2.5 rounded-lg border border-gray-200 text-slate-900';

// Dua kolom yang saling menghitung; yang disimpan hanya persen berpresisi penuh.
export default function DiscountFields({ price, discountPercent, onChange }: DiscountFieldsProps) {
  // Isi kolom harga akhir saat admin sedang mengetik di sana, agar tidak dibulatkan ulang di tengah ketikan.
  const [finalDraft, setFinalDraft] = useState<string | null>(null);

  const basePrice = Number(price);
  const percent = Number(discountPercent);
  const derivedFinal =
    basePrice > 0 && percent > 0 && percent < 100 ? String(finalFromPercent(basePrice, percent)) : '';

  const handleFinalChange = (value: string) => {
    setFinalDraft(value);
    if (value === '') {
      onChange('');
      return;
    }
    const nextPercent = percentFromFinalPrice(basePrice, Number(value));
    onChange(nextPercent > 0 ? String(nextPercent) : '');
  };

  return (
    <div className="grid grid-cols-2 gap-3">
      <div>
        <label htmlFor="discount-percent" className="block text-slate-500 mb-1">
          Diskon (%)
        </label>
        <input
          id="discount-percent"
          type="number"
          min={0}
          max={99.99}
          step="any"
          value={
            discountPercent !== '' && finalDraft !== null
              ? String(Math.round(percent * 100) / 100)
              : discountPercent
          }
          onFocus={() => setFinalDraft(null)}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Kosong = tanpa diskon"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="discount-final-price" className="block text-slate-500 mb-1">
          Harga setelah diskon (Rp)
        </label>
        <input
          id="discount-final-price"
          type="number"
          min={1}
          value={finalDraft ?? derivedFinal}
          onChange={(e) => handleFinalChange(e.target.value)}
          onBlur={() => setFinalDraft(null)}
          placeholder="Hitung otomatis"
          disabled={!(basePrice > 0)}
          className={`${inputClass} disabled:opacity-50`}
        />
      </div>
    </div>
  );
}
