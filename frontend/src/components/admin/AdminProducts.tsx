
'use client';

import type { ChangeEvent, FormEvent } from 'react';
import type {
  ProductItem,
  CategoryItem,
  BrandItem,
} from '@/types/admin';

interface AdminProductsProps {
  products: ProductItem[];
  categories: CategoryItem[];
  brands: BrandItem[];
  name: string;
  description: string;
  price: string;
  stock: string;
  weight: string;
  variant: string;
  categoryId: string;
  brandId: string;
  imageFiles: File[];
  editingId: string | null;
  loading: boolean;
  onNameChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onPriceChange: (value: string) => void;
  onStockChange: (value: string) => void;
  onWeightChange: (value: string) => void;
  onVariantChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onBrandChange: (value: string) => void;
  onImageFilesChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  onReset: () => void;
  onEdit: (product: ProductItem) => void;
  onDelete: (id: string, name: string) => void;
}

const MAX_PRODUCT_IMAGES = 5;

export default function AdminProducts({
  products,
  categories,
  brands,
  name,
  description,
  price,
  stock,
  weight,
  variant,
  categoryId,
  brandId,
  imageFiles,
  editingId,
  loading,
  onNameChange,
  onDescriptionChange,
  onPriceChange,
  onStockChange,
  onWeightChange,
  onVariantChange,
  onCategoryChange,
  onBrandChange,
  onImageFilesChange,
  onSubmit,
  onReset,
  onEdit,
  onDelete,
}: AdminProductsProps) {
  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-xl border border-gray-200">
        <div className="flex justify-between items-center mb-3">
          <h2 className="text-xs font-bold uppercase">
            {editingId ? 'Edit Produk' : 'Tambah Produk Baru'}
          </h2>

          {editingId && (
            <button
              type="button"
              onClick={onReset}
              className="text-[11px] text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Batal Edit
            </button>
          )}
        </div>

        <form onSubmit={onSubmit} className="space-y-3 text-xs">
          <input
            type="text"
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder="Nama Produk"
            required
            className="w-full bg-gray-50 p-2.5 rounded-lg border border-gray-200 text-slate-900"
          />

          <div className="grid grid-cols-3 gap-3">
            <input
              type="number"
              value={price}
              onChange={(e) => onPriceChange(e.target.value)}
              placeholder="Harga (Rp)"
              required
              className="bg-gray-50 p-2.5 rounded-lg border border-gray-200 text-slate-900"
            />

            <input
              type="number"
              value={stock}
              onChange={(e) => onStockChange(e.target.value)}
              placeholder="Stok"
              required
              className="bg-gray-50 p-2.5 rounded-lg border border-gray-200 text-slate-900"
            />

            <input
              type="number"
              value={weight}
              onChange={(e) => onWeightChange(e.target.value)}
              placeholder="Berat (gram)"
              required
              className="bg-gray-50 p-2.5 rounded-lg border border-gray-200 text-slate-900"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-500 mb-1">
                Varian
              </label>
              <select
                value={variant}
                onChange={(e) => onVariantChange(e.target.value)}
                className="w-full bg-gray-50 p-2.5 rounded-lg border border-gray-200 text-slate-900"
              >
                {['Standard', 'Aksesoris', 'Tenda', 'Meja', 'Kompor', 'Lampu'].map(
                  (item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  )
                )}
              </select>
            </div>

            <div>
              <label className="block text-slate-500 mb-1">
                Kategori
              </label>
              <select
                value={categoryId}
                onChange={(e) => onCategoryChange(e.target.value)}
                className="w-full bg-gray-50 p-2.5 rounded-lg border border-gray-200 text-slate-900"
              >
                <option value="">Pilih Kategori...</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-500 mb-1">
              Brand
            </label>
            <select
              value={brandId}
              onChange={(e) => onBrandChange(e.target.value)}
              className="w-full bg-gray-50 p-2.5 rounded-lg border border-gray-200 text-slate-900"
            >
              <option value="">Pilih Brand...</option>
              {brands.map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {brand.name}
                </option>
              ))}
            </select>
          </div>

          <textarea
            value={description}
            onChange={(e) => onDescriptionChange(e.target.value)}
            placeholder="Deskripsi..."
            rows={2}
            className="w-full bg-gray-50 p-2.5 rounded-lg border border-gray-200 text-slate-900"
          />

          <div className="space-y-1">
            <input
              key={imageFiles.length}
              type="file"
              accept="image/*"
              multiple
              onChange={onImageFilesChange}
              className="w-full text-slate-500"
            />

            {imageFiles.length > 0 && (
              <p className="text-[11px] text-orange-400">
                {imageFiles.length} foto dipilih (maks. {MAX_PRODUCT_IMAGES} file):{' '}
                {imageFiles.map((file) => file.name).join(', ')}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-orange-600 hover:bg-orange-500 py-2.5 rounded-lg font-bold text-white cursor-pointer disabled:opacity-50"
          >
            {loading
              ? 'Menyimpan...'
              : editingId
                ? 'Perbarui Produk'
                : 'Simpan Produk'}
          </button>
        </form>
      </div>

      <div className="bg-white p-5 rounded-xl border border-gray-200 space-y-2">
        <h2 className="text-xs font-bold uppercase mb-3">
          Daftar Produk ({products.length})
        </h2>

        {products.map((product) => (
          <div
            key={product.id}
            className="flex flex-wrap justify-between items-center gap-3 bg-gray-50 p-3 rounded-lg border border-gray-200 text-xs"
          >
            <div>
              <span className="font-bold text-slate-900">
                {product.name}
              </span>
              <span className="text-slate-500 ml-2">
                ({product.variant})
              </span>

              {product.category && (
                <span className="bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded ml-2 text-[10px]">
                  {product.category.name}
                </span>
              )}

              {product.brand && (
                <span className="bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded ml-2 text-[10px]">
                  {product.brand.name}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span className="text-orange-400 font-semibold">
                Rp {Number(product.price).toLocaleString('id-ID')}
              </span>

              <button
                type="button"
                onClick={() => onEdit(product)}
                className="text-blue-400 hover:underline cursor-pointer"
              >
                Edit
              </button>

              <button
                type="button"
                onClick={() => onDelete(product.id, product.name)}
                className="text-red-400 hover:underline cursor-pointer"
              >
                Hapus
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

