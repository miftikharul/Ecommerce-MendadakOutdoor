"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useWishlist } from "@/context/WishlistContext";
import { useCart } from "@/context/CartContext";
import Toast from "@/components/Toast";
import type { Product } from "@/types";
import Image from "next/image";
import { API_URL } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import PriceDisplay from "@/components/PriceDisplay";

interface ProductGridProps {
  products?: Product[];
  loading?: boolean;
  paginatedProducts?: Product[];
  sortedProducts?: Product[];
  totalPages?: number;
  currentPage?: number;
  setCurrentPage?: (page: number) => void;
  onShowToast?: (msg: string) => void;
}

export default function ProductGrid({
  products,
  loading = false,
  paginatedProducts,
  sortedProducts,
  totalPages,
  currentPage,
  setCurrentPage,
  onShowToast,
}: ProductGridProps) {
  const router = useRouter();
  const { toggleWishlist, isWishlisted } = useWishlist();
  const { addToCart } = useCart();
  const [localToast, setLocalToast] = useState<string | null>(null);

  const triggerToast = (msg: string) => {
    if (onShowToast) {
      onShowToast(msg);
      return;
    }

    setLocalToast(msg);
    setTimeout(() => setLocalToast(null), 3000);
  };

  const displayProducts = paginatedProducts || products || [];
  const totalCount = sortedProducts ? sortedProducts.length : displayProducts.length;

  const getProductImage = (product: Product): string => {
    const img = product.image || product.images?.[0];
    if (!img) return "";
    return img.startsWith("http") ? img : `${API_URL}${img}`;
  };

  const handleAddToCart = (
    product: Product,
    e: React.MouseEvent<HTMLButtonElement>,
  ) => {
    e.preventDefault();
    e.stopPropagation();

    addToCart({
      id: product.id,
      name: product.name,
      price: Number(product.finalPrice ?? product.price),
      weight: Number(product.weight || 1000),
      image: getProductImage(product),
      quantity: 1,
      variant: product.variant || "Standard",
    });

    triggerToast(`🛒 Berhasil memasukkan "${product.name}" ke keranjang!`);
  };

  const handleDirectCheckout = (
    product: Product,
    e: React.MouseEvent<HTMLButtonElement>,
  ) => {
    e.preventDefault();
    e.stopPropagation();

    const buyNowItem = [
      {
        id: product.id,
        name: product.name,
        price: Number(product.finalPrice ?? product.price),
        weight: Number(product.weight || 1000),
        image: getProductImage(product),
        quantity: 1,
        variant: product.variant || "Standard",
      },
    ];

    localStorage.setItem("cart", JSON.stringify(buyNowItem));
    router.push("/checkout");
  };

  const handleToggleWishlist = (
    product: Product,
    e: React.MouseEvent<HTMLButtonElement>,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product);
  };

  if (loading) {
    return (
      <div className="py-10 text-center">
        <p className="text-slate-500 font-medium">Memuat data produk...</p>
      </div>
    );
  }

  return (
    <div className="py-5">
      {displayProducts.length === 0 ? (
        <div className="bg-white p-10 text-center rounded-xl border border-gray-200">
          <p className="text-slate-500 font-medium">
            Tidak ada produk yang sesuai dengan filter atau pencarian.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-2.5 sm:gap-3">
          {displayProducts.map((product) => {
            const displayImg = getProductImage(product);
            const isFav = isWishlisted(product.id);
            const stockCount = product.totalStock ?? product.stock;
            const soldOut = typeof stockCount === "number" && stockCount <= 0;
            const hasPriceRange =
              product.hasVariants &&
              product.minFinalPrice !== undefined &&
              product.maxFinalPrice !== undefined &&
              product.minFinalPrice !== product.maxFinalPrice;

            return (
              <article
                key={product.id}
                className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition border border-gray-200 flex flex-col relative"
              >
                <button
                  type="button"
                  onClick={(e) => handleToggleWishlist(product, e)}
                  className="absolute top-2 right-2 z-30 bg-white/95 hover:bg-white p-1.5 rounded-full shadow-sm border border-gray-200 transition cursor-pointer"
                  title="Simpan ke Wishlist"
                >
                  <span className={`text-sm ${isFav ? "text-red-500" : "text-gray-400"}`}>
                    {isFav ? "❤️" : "🤍"}
                  </span>
                </button>

                <div
                  onClick={() => router.push(`/product/${product.id}`)}
                  className="h-32 sm:h-36 bg-gray-50 relative overflow-hidden cursor-pointer"
                >
                  {product.discountPercent ? (
                    <span className="absolute top-3 left-3 z-10 rounded-md bg-red-600 px-2 py-1 text-xs font-bold text-white shadow">
                      -{Math.round(product.discountPercent)}%
                    </span>
                  ) : null}

                  {displayImg ? (
                    <Image
                      src={displayImg}
                      alt={product.name}
                      fill
                      unoptimized
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                      className="object-cover hover:scale-105 transition duration-300"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full text-gray-400 text-xs">
                      [ Tanpa Foto ]
                    </div>
                  )}
                </div>

                <div className="p-2.5 flex flex-col flex-grow">
                  <div className="flex-grow">
                    <h3
                      onClick={() => router.push(`/product/${product.id}`)}
                      className="font-semibold text-slate-800 hover:text-orange-600 transition line-clamp-2 text-[13px] cursor-pointer min-h-9"
                    >
                      {product.name}
                    </h3>

                    <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                      {product.description || "Peralatan outdoor berkualitas tinggi."}
                    </p>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-gray-100 flex flex-col gap-1.5">
                    {hasPriceRange ? (
                      <span className="font-bold text-orange-600 text-[13px]">
                        {formatRupiah(product.minFinalPrice ?? 0)} - {formatRupiah(product.maxFinalPrice ?? 0)}
                      </span>
                    ) : (
                      <PriceDisplay
                        finalPrice={Number(product.finalPrice ?? product.price)}
                        originalPrice={Number(product.price)}
                        discountPercent={product.discountPercent}
                      />
                    )}

                    <span className="text-[10px] text-slate-500 font-medium">
                      {soldOut ? "Habis" : `Stok: ${stockCount ?? "10"}`}
                    </span>
                  </div>

                  {/* Produk bervarian harus dipilih variannya di halaman produk */}
                  {product.hasVariants ? (
                    <button
                      type="button"
                      onClick={() => router.push(`/product/${product.id}`)}
                      disabled={soldOut}
                      className="mt-3 w-full bg-orange-500 hover:bg-orange-600 disabled:bg-gray-200 disabled:text-slate-400 text-white text-[10px] font-semibold py-1.5 rounded-lg transition text-center shadow-sm cursor-pointer disabled:cursor-not-allowed"
                    >
                      {soldOut ? "Stok Habis" : "Pilih Varian"}
                    </button>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 mt-3">
                      <button
                        type="button"
                        onClick={(e) => handleAddToCart(product, e)}
                        disabled={soldOut}
                        className="bg-white hover:bg-gray-50 disabled:opacity-50 text-slate-700 text-[10px] font-semibold py-1.5 rounded-lg border border-gray-300 transition text-center cursor-pointer disabled:cursor-not-allowed"
                      >
                        🛒 +Keranjang
                      </button>

                      <button
                        type="button"
                        onClick={(e) => handleDirectCheckout(product, e)}
                        disabled={soldOut}
                        className="bg-orange-500 hover:bg-orange-600 disabled:bg-gray-200 disabled:text-slate-400 text-white text-[10px] font-semibold py-1.5 rounded-lg transition text-center shadow-sm cursor-pointer disabled:cursor-not-allowed"
                      >
                        ⚡ Beli
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {totalPages && totalPages > 1 && setCurrentPage && (
        <div className="flex justify-center items-center flex-wrap gap-2 pt-7">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
            <button
              key={page}
              onClick={() => setCurrentPage(page)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                currentPage === page
                  ? "bg-orange-500 text-white shadow-sm"
                  : "bg-white text-slate-600 border border-gray-200 hover:bg-orange-50 hover:text-orange-600"
              }`}
            >
              {page}
            </button>
          ))}
        </div>
      )}

      {!onShowToast && localToast && (
        <Toast message={localToast} onClose={() => setLocalToast(null)} />
      )}
    </div>
  );
}
