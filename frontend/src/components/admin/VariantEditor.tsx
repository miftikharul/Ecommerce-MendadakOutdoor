'use client';

import { Plus, Trash2 } from 'lucide-react';

export interface VariantDraft {
  id?: string;
  name: string;
  price: string;
  weight: string;
  stock: string;
}

interface VariantEditorProps {
  variants: VariantDraft[];
  onChange: (variants: VariantDraft[]) => void;
}

const inputClass = 'w-full bg-white p-2 rounded-lg border border-gray-200 text-slate-900';

export default function VariantEditor({ variants, onChange }: VariantEditorProps) {
  const updateRow = (index: number, patch: Partial<VariantDraft>) => {
    onChange(variants.map((variant, i) => (i === index ? { ...variant, ...patch } : variant)));
  };

  const addRow = () => {
    onChange([...variants, { name: '', price: '', weight: '', stock: '0' }]);
  };

  const removeRow = (index: number) => {
    onChange(variants.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="block text-slate-500">Varian produk (opsional)</span>
        <button
          type="button"
          onClick={addRow}
          className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-gray-50 cursor-pointer"
        >
          <Plus className="h-3 w-3" />
          Tambah varian
        </button>
      </div>

      {variants.length === 0 ? (
        <p className="text-[11px] text-gray-500">
          Tanpa varian, produk memakai satu harga dan satu stok di atas.
        </p>
      ) : (
        <div className="space-y-2">
          <p className="text-[11px] text-gray-500">
            Kolom harga dan berat boleh dikosongkan. Kosong berarti mengikuti harga dan berat produk.
          </p>

          {variants.map((variant, index) => (
            <div
              key={variant.id ?? `new-${index}`}
              className="grid grid-cols-2 gap-2 rounded-lg border border-gray-200 bg-gray-50 p-2 sm:grid-cols-[2fr_1fr_1fr_1fr_auto]"
            >
              <input
                type="text"
                value={variant.name}
                onChange={(e) => updateRow(index, { name: e.target.value })}
                placeholder="Nama varian"
                aria-label={`Nama varian ${index + 1}`}
                required
                className={`${inputClass} col-span-2 sm:col-span-1`}
              />
              <input
                type="number"
                min={0}
                value={variant.price}
                onChange={(e) => updateRow(index, { price: e.target.value })}
                placeholder="Harga (Rp)"
                aria-label={`Harga varian ${index + 1}`}
                className={inputClass}
              />
              <input
                type="number"
                min={1}
                value={variant.weight}
                onChange={(e) => updateRow(index, { weight: e.target.value })}
                placeholder="Berat (gram)"
                aria-label={`Berat varian ${index + 1}`}
                className={inputClass}
              />
              <input
                type="number"
                min={0}
                value={variant.stock}
                onChange={(e) => updateRow(index, { stock: e.target.value })}
                placeholder="Stok"
                aria-label={`Stok varian ${index + 1}`}
                required
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => removeRow(index)}
                aria-label={`Hapus varian ${index + 1}`}
                className="flex items-center justify-center rounded-lg px-2 text-red-500 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
