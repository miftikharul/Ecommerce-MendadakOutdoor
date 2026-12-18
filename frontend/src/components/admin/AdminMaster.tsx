
'use client';

import type { FormEvent } from 'react';
import type { CategoryItem, BrandItem } from '@/types/admin';

interface AdminMasterProps {
  categories: CategoryItem[];
  brands: BrandItem[];
  newCategoryName: string;
  newBrandName: string;
  onCategoryNameChange: (value: string) => void;
  onBrandNameChange: (value: string) => void;
  onAddCategory: (e: FormEvent<HTMLFormElement>) => void;
  onDeleteCategory: (id: string, name: string) => void;
  onAddBrand: (e: FormEvent<HTMLFormElement>) => void;
  onDeleteBrand: (id: string, name: string) => void;
}

export default function AdminMaster({
  categories,
  brands,
  newCategoryName,
  newBrandName,
  onCategoryNameChange,
  onBrandNameChange,
  onAddCategory,
  onDeleteCategory,
  onAddBrand,
  onDeleteBrand,
}: AdminMasterProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
      <div className="bg-white p-5 rounded-xl border border-gray-200 space-y-4">
        <h2 className="font-bold uppercase text-slate-900">
          Kelola Kategori
        </h2>

        <form onSubmit={onAddCategory} className="flex gap-2">
          <input
            type="text"
            value={newCategoryName}
            onChange={(e) => onCategoryNameChange(e.target.value)}
            placeholder="Nama Kategori Baru..."
            required
            className="flex-1 min-w-0 bg-gray-50 p-2.5 rounded-lg border border-gray-200 text-slate-900"
          />

          <button
            type="submit"
            className="bg-orange-600 hover:bg-orange-500 px-4 py-2.5 rounded-lg font-bold text-white cursor-pointer"
          >
            Tambah
          </button>
        </form>

        <div className="space-y-2 pt-2 max-h-60 overflow-y-auto">
          {categories.length === 0 ? (
            <p className="text-slate-500 text-center py-4">
              Belum ada kategori.
            </p>
          ) : (
            categories.map((category) => (
              <div
                key={category.id}
                className="bg-gray-50 p-3 rounded-lg border border-gray-200 text-slate-900 flex justify-between items-center"
              >
                <span className="font-medium">{category.name}</span>

                <button
                  type="button"
                  onClick={() =>
                    onDeleteCategory(category.id, category.name)
                  }
                  className="text-red-400 hover:text-red-300 text-xs px-2 py-1 bg-red-500/10 rounded border border-red-500/20 cursor-pointer"
                >
                  Hapus
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="bg-white p-5 rounded-xl border border-gray-200 space-y-4">
        <h2 className="font-bold uppercase text-slate-900">
          Kelola Brand
        </h2>

        <form onSubmit={onAddBrand} className="flex gap-2">
          <input
            type="text"
            value={newBrandName}
            onChange={(e) => onBrandNameChange(e.target.value)}
            placeholder="Nama Brand Baru..."
            required
            className="flex-1 min-w-0 bg-gray-50 p-2.5 rounded-lg border border-gray-200 text-slate-900"
          />

          <button
            type="submit"
            className="bg-orange-600 hover:bg-orange-500 px-4 py-2.5 rounded-lg font-bold text-white cursor-pointer"
          >
            Tambah
          </button>
        </form>

        <div className="space-y-2 pt-2 max-h-60 overflow-y-auto">
          {brands.length === 0 ? (
            <p className="text-slate-500 text-center py-4">
              Belum ada brand.
            </p>
          ) : (
            brands.map((brand) => (
              <div
                key={brand.id}
                className="bg-gray-50 p-3 rounded-lg border border-gray-200 text-slate-900 flex justify-between items-center"
              >
                <span className="font-medium">{brand.name}</span>

                <button
                  type="button"
                  onClick={() =>
                    onDeleteBrand(brand.id, brand.name)
                  }
                  className="text-red-400 hover:text-red-300 text-xs px-2 py-1 bg-red-500/10 rounded border border-red-500/20 cursor-pointer"
                >
                  Hapus
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
