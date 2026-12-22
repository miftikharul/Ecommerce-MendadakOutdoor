"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import ProductGrid from "@/components/ProductGrid";
import type { Product } from "@/types";
import { API_URL } from "@/lib/api";

interface CategoryItem {
  id: string | number;
  name: string;
}

interface CatalogProduct {
  id: string | number;
  name: string;
  description?: string | null;
  price: number;
  minFinalPrice?: number;
  createdAt?: string | null;
  category?: string | { name?: string | null } | null;
  brand?: string | { name?: string | null } | null;
}

function isCategoryItem(value: unknown): value is CategoryItem {
  if (typeof value !== "object" || value === null) return false;

  const category = value as Record<string, unknown>;

  return (
    (typeof category.id === "string" || typeof category.id === "number") &&
    typeof category.name === "string"
  );
}


function isFeaturedCategory(category: string): boolean {
  const name = category.toLowerCase();

  return (
    name.includes("tenda") ||
    name.includes("flysheet") ||
    name.includes("furniture")
  );
}
export default function CatalogContainer({
  initialProducts,
}: {
  initialProducts: CatalogProduct[];
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [priceRange, setPriceRange] = useState<string>("semua");
  const [sortBy, setSortBy] = useState<string>("terbaru");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [apiCategories, setApiCategories] = useState<CategoryItem[]>([]);

  const itemsPerPage = 8;

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await fetch(`${API_URL}/api/categories`);

        if (!res.ok) return;

        const data: unknown = await res.json();

        if (Array.isArray(data)) {
          setApiCategories(data.filter(isCategoryItem));
        }
      } catch (err) {
        console.error("Gagal memuat kategori:", err);
      }
    };

    fetchCategories();
  }, []);

  const getProductCategoryName = (product: CatalogProduct): string => {
    if (
      typeof product.category === "string" &&
      product.category.trim() !== ""
    ) {
      return product.category.trim();
    }

    if (
      product.category &&
      typeof product.category === "object" &&
      product.category.name?.trim()
    ) {
      return product.category.name.trim();
    }

    return "Tanpa Kategori";
  };

  const categoryCounts: Record<string, number> = {};

  initialProducts.forEach((product) => {
    const category = getProductCategoryName(product);
    categoryCounts[category] = (categoryCounts[category] || 0) + 1;
  });

  const categories =
    apiCategories.length > 0
      ? apiCategories.map((category) => category.name)
      : Object.keys(categoryCounts);

  const preferredCategories = categories.filter(isFeaturedCategory);

  const featuredCategories = [
    ...preferredCategories,
    ...categories.filter((category) => !preferredCategories.includes(category)),
  ].slice(0, 2);

  const otherCategories = categories.filter(
    (category) => !featuredCategories.includes(category),
  );
  const filteredProducts = initialProducts.filter((product) => {
    const category = getProductCategoryName(product);

    const matchesCategory =
      selectedCategory === "Semua" || category === selectedCategory;

    const productBrand =
      typeof product.brand === "string"
        ? product.brand
        : product.brand?.name || "";

    const query = searchQuery.toLowerCase();

    const matchesSearch =
      product.name.toLowerCase().includes(query) ||
      (product.description?.toLowerCase().includes(query) ?? false) ||
      productBrand.toLowerCase().includes(query);

    // Harga efektif terendah: setelah diskon dan, untuk produk bervarian, varian termurah.
    let matchesPrice = true;
    const price = Number(product.minFinalPrice ?? product.price ?? 0);

    if (priceRange === "dibawah-100k") {
      matchesPrice = price < 100000;
    } else if (priceRange === "100k-500k") {
      matchesPrice = price >= 100000 && price <= 500000;
    } else if (priceRange === "diatas-500k") {
      matchesPrice = price > 500000;
    }

    return matchesCategory && matchesSearch && matchesPrice;
  });

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    const priceA = Number(a.minFinalPrice ?? a.price ?? 0);
    const priceB = Number(b.minFinalPrice ?? b.price ?? 0);

    const dateA = new Date(a.createdAt || 0).getTime();
    const dateB = new Date(b.createdAt || 0).getTime();

    if (sortBy === "termurah") return priceA - priceB;
    if (sortBy === "termahal") return priceB - priceA;

    return dateB - dateA;
  });

  const totalPages = Math.ceil(sortedProducts.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;

  const normalizeProduct = (product: CatalogProduct): Product => ({
    ...product,
    brand:
      typeof product.brand === "string"
        ? product.brand
        : (product.brand?.name ?? null),
    category:
      typeof product.category === "object" && product.category !== null
        ? { name: product.category.name ?? undefined }
        : product.category,
    createdAt: product.createdAt ?? undefined,
  });

  const normalizedSortedProducts = sortedProducts.map(normalizeProduct);
  const normalizedPaginatedProducts = normalizedSortedProducts.slice(
    startIndex,
    startIndex + itemsPerPage,
  );

  return (
    <div className="space-y-5 bg-white text-slate-800">
      <Navbar
        selectedCategory={selectedCategory}
        onSelectCategory={(category: string) => {
          setSelectedCategory(category);
          setCurrentPage(1);
        }}
        searchQuery={searchQuery}
        onSearchChange={(value: string) => {
          setSearchQuery(value);
          setCurrentPage(1);
        }}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <section className="bg-white p-4 sm:p-5 rounded-xl border border-gray-200 shadow-sm space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1.5">
                Cari Produk
              </label>
              <input
                type="text"
                placeholder="Cari tenda, kompor, carrier..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full bg-gray-50 text-slate-800 placeholder-gray-400 text-sm px-3.5 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1.5">
                Rentang Harga
              </label>
              <select
                value={priceRange}
                onChange={(e) => {
                  setPriceRange(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full bg-gray-50 text-slate-800 text-sm px-3.5 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:border-orange-500 cursor-pointer"
              >
                <option value="semua">Semua Harga</option>
                <option value="dibawah-100k">Di bawah Rp 100.000</option>
                <option value="100k-500k">Rp 100.000 - Rp 500.000</option>
                <option value="diatas-500k">Di atas Rp 500.000</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1.5">
                Urutkan Berdasarkan
              </label>
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full bg-gray-50 text-slate-800 text-sm px-3.5 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:border-orange-500 cursor-pointer"
              >
                <option value="terbaru">Terbaru</option>
                <option value="termurah">Harga Termurah</option>
                <option value="termahal">Harga Termahal</option>
              </select>
            </div>
          </div>

          <div className="pt-5 border-t border-gray-100 space-y-5">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Kategori Produk</h3>
              <p className="text-sm text-slate-500 mt-1">
                Temukan perlengkapan yang sesuai dengan kebutuhan petualanganmu.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {featuredCategories.map((category, index) => (
                <button
                  key={category}
                  onClick={() => {
                    setSelectedCategory(category);
                    setCurrentPage(1);
                  }}
                  className={`group relative min-h-40 sm:min-h-48 overflow-hidden rounded-xl p-5 sm:p-7 text-left transition-all duration-300 cursor-pointer ${
                    selectedCategory === category
                      ? "ring-2 ring-orange-500 ring-offset-2"
                      : "hover:-translate-y-1"
                  } ${
                    index === 0
                      ? "bg-gradient-to-br from-slate-900 via-slate-800 to-slate-700"
                      : "bg-gradient-to-br from-slate-800 via-slate-700 to-slate-600"
                  }`}
                >
                  <span className="absolute -right-10 -top-16 h-48 w-48 rounded-full border border-white/10 transition-transform duration-500 group-hover:scale-110" />
                  <span className="absolute -right-2 -bottom-24 h-52 w-52 rounded-full border border-orange-400/20" />

                  <span className="relative z-10 flex h-full flex-col items-start justify-between gap-7">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-orange-400">
                      Kategori Pilihan
                    </span>

                    <span>
                      <span className="block text-xl sm:text-2xl font-extrabold text-white">
                        {category}
                      </span>
                      <span className="mt-1 block text-xs text-slate-300">
                        {categoryCounts[category] || 0} produk tersedia
                      </span>
                      <span className="mt-4 inline-flex items-center gap-2 rounded-md bg-orange-600 px-4 py-2 text-xs font-bold text-white transition-colors group-hover:bg-orange-500">
                        BELI SEKARANG →
                      </span>
                    </span>
                  </span>
                </button>
              ))}
            </div>

            {otherCategories.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-slate-800">
                  Kategori Lainnya
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
                  {otherCategories.map((category) => (
                    <button
                      key={category}
                      onClick={() => {
                        setSelectedCategory(category);
                        setCurrentPage(1);
                      }}
                      className={`min-h-20 rounded-lg border p-3 text-left transition-all cursor-pointer ${
                        selectedCategory === category
                          ? "border-orange-400 bg-orange-50"
                          : "border-gray-200 bg-white hover:border-orange-300 hover:bg-orange-50/40"
                      }`}
                    >
                      <span className={`block text-xs font-bold ${
                        selectedCategory === category
                          ? "text-orange-700"
                          : "text-slate-800"
                      }`}>
                        {category}
                      </span>
                      <span className="mt-1 block text-[10px] text-slate-500">
                        {categoryCounts[category] || 0} produk
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 border-b border-gray-200 pb-3 mt-6">
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              Katalog Peralatan Lapangan
            </h2>
            <p className="text-sm text-slate-500">
              Pilih perlengkapan terbaik untuk kenyamanan petualanganmu.
            </p>
          </div>

          <span className="text-xs font-medium text-slate-500">
            Menampilkan {normalizedPaginatedProducts.length} dari {sortedProducts.length} produk
          </span>
        </div>

        <ProductGrid
          loading={false}
          paginatedProducts={normalizedPaginatedProducts}
          sortedProducts={normalizedSortedProducts}
          totalPages={totalPages}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
        />
      </div>
    </div>
  );
}
