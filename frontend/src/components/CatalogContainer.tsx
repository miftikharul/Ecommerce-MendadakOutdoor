"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import ProductGrid from "@/components/ProductGrid";
import type { Product } from "@/types";
import { API_URL } from '@/lib/api';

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

  const paginatedProducts = sortedProducts.slice(
    startIndex,
    startIndex + itemsPerPage,
  );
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
    <div className="space-y-6">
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

      <div className="bg-[#1C2541]/40 p-5 rounded-2xl border border-slate-800 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-[11px] font-bold text-slate-400 block mb-1">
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
              className="w-full bg-[#0B132B] text-white placeholder-slate-400 text-xs px-4 py-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-400 block mb-1">
              Rentang Harga
            </label>
            <select
              value={priceRange}
              onChange={(e) => {
                setPriceRange(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-[#0B132B] text-white text-xs px-4 py-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-orange-500 cursor-pointer"
            >
              <option value="semua">Semua Harga</option>
              <option value="dibawah-100k">Di bawah Rp 100.000</option>
              <option value="100k-500k">Rp 100.000 - Rp 500.000</option>
              <option value="diatas-500k">Di atas Rp 500.000</option>
            </select>
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-400 block mb-1">
              Urutkan Berdasarkan
            </label>
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-[#0B132B] text-white text-xs px-4 py-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-orange-500 cursor-pointer"
            >
              <option value="terbaru">Terbaru</option>
              <option value="termurah">Harga Termurah</option>
              <option value="termahal">Harga Termahal</option>
            </select>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-800/80 flex items-center space-x-2 overflow-x-auto pb-1">
          <span className="text-[11px] font-bold text-slate-400 shrink-0">
            Kategori:
          </span>

          <button
            onClick={() => {
              setSelectedCategory("Semua");
              setCurrentPage(1);
            }}
            className={`px-3 py-1 rounded-xl text-xs font-bold transition shrink-0 cursor-pointer ${
              selectedCategory === "Semua"
                ? "bg-orange-500 text-white shadow-md"
                : "bg-[#0B132B] text-slate-400 hover:text-white border border-slate-800"
            }`}
          >
            Semua ({initialProducts.length})
          </button>

          {categories.map((category) => (
            <button
              key={category}
              onClick={() => {
                setSelectedCategory(category);
                setCurrentPage(1);
              }}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition shrink-0 cursor-pointer ${
                selectedCategory === category
                  ? "bg-orange-500 text-white shadow-md"
                  : "bg-[#0B132B] text-slate-400 hover:text-white border border-slate-800"
              }`}
            >
              {category} ({categoryCounts[category] || 0})
            </button>
          ))}
        </div>
      </div>

      <div className="flex justify-between items-center border-b border-slate-800 pb-3">
        <div>
          <h2 className="text-xl font-black text-white">
            Katalog Peralatan Lapangan
          </h2>
          <p className="text-xs text-slate-400">
            Pilih perlengkapan terbaik untuk kenyamanan petualanganmu.
          </p>
        </div>

        <span className="text-xs font-bold text-slate-400">
          Menampilkan {paginatedProducts.length} dari {sortedProducts.length}{" "}
          produk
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
  );
}
