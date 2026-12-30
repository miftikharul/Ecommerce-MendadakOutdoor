"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import ProductGrid from "@/components/ProductGrid";
import type { Product } from "@/types";
import { useCatalog } from "@/context/CatalogContext";
import { useMounted } from "@/hooks/useMounted";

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

export default function CatalogContainer({
  initialProducts,
}: {
  initialProducts: CatalogProduct[];
}) {
  // Kategori disimpan di URL (?kategori=Tenda) supaya bisa ditautkan, misalnya dari footer.
  const searchParams = useSearchParams();
  const selectedCategory = searchParams.get("kategori") || "Semua";
  const catalog = useCatalog();
  const {
    setPriceRange,
    resetFilters,
    resultsRequest,
    takeResultsRequest,
  } = catalog;
  // Pengunjung bisa mengetik sebelum daftar ini dihidrasi; render pertama harus sama dengan server.
  const mounted = useMounted();
  const searchQuery = mounted ? catalog.searchQuery : "";
  const priceRange = mounted ? catalog.priceRange : "semua";
  const [sortBy, setSortBy] = useState<string>("terbaru");

  // Habis dibagi 2 dan 3, supaya baris penuh di HP maupun laptop.
  const itemsPerPage = 12;

  // Nomor halaman hanya berlaku untuk saringan tempat ia dipilih; saringan lain mulai dari halaman 1.
  const filterKey = [selectedCategory, searchQuery, priceRange, sortBy].join("|");
  const [pagination, setPagination] = useState({ filterKey, page: 1 });
  const currentPage = pagination.filterKey === filterKey ? pagination.page : 1;

  useEffect(() => {
    if (takeResultsRequest()) {
      document.getElementById("katalog")?.scrollIntoView({ behavior: "smooth" });
    }
  }, [resultsRequest, takeResultsRequest]);

  const selectCategory = (category: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (category === "Semua") params.delete("kategori");
    else params.set("kategori", category);

    const query = params.toString();
    window.history.pushState(null, "", query ? `/?${query}` : "/");
  };

  const hasActiveFilter =
    selectedCategory !== "Semua" || searchQuery.trim() !== "" || priceRange !== "semua";

  const showAllProducts = () => {
    resetFilters();
    if (selectedCategory !== "Semua") selectCategory("Semua");
  };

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

    return "Lainnya";
  };

  const categoryCounts: Record<string, number> = {};

  initialProducts.forEach((product) => {
    const category = getProductCategoryName(product);
    categoryCounts[category] = (categoryCounts[category] || 0) + 1;
  });

  // Hanya kategori yang ada isinya; kategori kosong tetap bisa dibuka lewat tautan footer.
  const categories = Object.keys(categoryCounts).sort((a, b) => categoryCounts[b] - categoryCounts[a]);
  const tabs = ["Semua", ...categories];

  const filteredProducts = initialProducts.filter((product) => {
    const category = getProductCategoryName(product);

    const matchesCategory =
      selectedCategory === "Semua" || category === selectedCategory;

    const productBrand =
      typeof product.brand === "string"
        ? product.brand
        : product.brand?.name || "";

    const query = searchQuery.trim().toLowerCase();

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

  const goToPage = (page: number) => {
    setPagination({ filterKey, page });
    document.getElementById("katalog")?.scrollIntoView({ behavior: "smooth" });
  };

  const selectClass =
    "h-11 cursor-pointer rounded-[5px] border-[1.5px] border-line bg-white px-2.5 pt-0.5 font-semibold text-ink";

  return (
    <section id="katalog" className="wrap scroll-mt-[104px] pt-4 pb-11 lg:scroll-mt-16 lg:pt-10 lg:pb-16">
      <h2 className="sr-only">Produk</h2>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 lg:mb-6">
        <div className="-ml-3.5 flex max-w-[calc(100%+14px)] gap-1 overflow-x-auto [scrollbar-width:none]">
          {tabs.map((category) => (
            <button
              key={category}
              type="button"
              aria-pressed={selectedCategory === category}
              onClick={() => selectCategory(category)}
              className={`min-h-[46px] cursor-pointer border-b-[3px] px-3.5 pt-0.5 text-[17px] font-bold whitespace-nowrap lg:text-lg ${
                selectedCategory === category ? "border-brand" : "border-transparent text-ink-soft hover:text-ink"
              }`}
            >
              {category}
              <span className="ml-1 text-sm font-semibold tabular-nums">
                {category === "Semua" ? initialProducts.length : categoryCounts[category]}
              </span>
            </button>
          ))}
        </div>

        {/* Dengan sedikit produk, pilihan ini hanya mendorong produk ke bawah di HP. */}
        <div className={`${initialProducts.length > 8 ? "flex" : "hidden lg:flex"} flex-wrap gap-2.5 text-[15px]`}>
          <select
            aria-label="Rentang harga"
            value={priceRange}
            onChange={(e) => setPriceRange(e.target.value)}
            className={selectClass}
          >
            <option value="semua">Semua harga</option>
            <option value="dibawah-100k">Di bawah Rp 100.000</option>
            <option value="100k-500k">Rp 100.000 - Rp 500.000</option>
            <option value="diatas-500k">Di atas Rp 500.000</option>
          </select>
          <select
            aria-label="Urutkan"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className={selectClass}
          >
            <option value="terbaru">Terbaru</option>
            <option value="termurah">Harga terendah</option>
            <option value="termahal">Harga tertinggi</option>
          </select>
        </div>
      </div>

      {hasActiveFilter && sortedProducts.length > 0 && (
        <p className="mb-5 text-[15px] text-ink-soft">
          {sortedProducts.length} produk
          {selectedCategory !== "Semua" && ` di ${selectedCategory}`}
          {searchQuery.trim() && ` untuk “${searchQuery.trim()}”`}.{" "}
          <button type="button" onClick={showAllProducts} className="link min-h-10 text-ink">
            Tampilkan semua produk
          </button>
        </p>
      )}

      {sortedProducts.length > 0 ? (
        <ProductGrid products={normalizedPaginatedProducts} />
      ) : (
        <div className="max-w-[46ch] py-10 text-lg">
          <p>
            {hasActiveFilter
              ? `Belum ada produk${selectedCategory !== "Semua" ? ` di ${selectedCategory}` : ""}${
                  searchQuery.trim() ? ` yang cocok dengan “${searchQuery.trim()}”` : ""
                }. Coba yang lain, atau tanya stoknya lewat WhatsApp.`
              : "Produk belum bisa ditampilkan. Muat ulang halaman ini, atau tanya lewat WhatsApp."}
          </p>
          {hasActiveFilter && (
            <button type="button" onClick={showAllProducts} className="btn btn-line mt-4">
              Tampilkan semua produk
            </button>
          )}
        </div>
      )}

      {totalPages > 1 && (
        <nav aria-label="Halaman produk" className="flex flex-wrap justify-center gap-2 pt-10">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
            <button
              key={page}
              type="button"
              aria-current={currentPage === page ? "page" : undefined}
              onClick={() => goToPage(page)}
              className={`h-11 min-w-11 cursor-pointer rounded-[5px] pt-0.5 font-bold tabular-nums ${
                currentPage === page ? "bg-ink text-white" : "hover:bg-lichen"
              }`}
            >
              {page}
            </button>
          ))}
        </nav>
      )}
    </section>
  );
}
