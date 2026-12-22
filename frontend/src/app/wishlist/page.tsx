"use client";

import React, { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Toast from "@/components/Toast";
import { useWishlist } from "@/context/WishlistContext";
import { useCart } from "@/context/CartContext";
import type { Product } from "@/types";
import Link from "next/link";
import { Heart, ShoppingBag, ArrowLeft } from "lucide-react";
import Image from "next/image";
import { API_URL } from "@/lib/api";
import { formatRupiah } from "@/lib/format";


export default function WishlistPage() {
  const { wishlist, toggleWishlist } = useWishlist();
  const { addToCart } = useCart();
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const getProductImage = (product: Product): string => {
    const img = product.image || product.images?.[0];
    if (!img) return "";
    return img.startsWith("http") ? img : `${API_URL}${img}`;
  };

  const getCategoryName = (product: Product): string => {
    const category = product.category;
    if (typeof category === "string") return category || "Outdoor";
    return category?.name || "Outdoor";
  };

  return (
    <main className="min-h-screen bg-white text-slate-800 flex flex-col justify-between">
      <div>
        <Navbar />

        <div className="max-w-7xl mx-auto px-6 md:px-8 py-8 space-y-6">
          <div className="text-xs text-slate-500 flex items-center space-x-2">
            <Link href="/" className="hover:text-orange-600 transition">
              Katalog
            </Link>
            <span>/</span>
            <span className="font-bold text-slate-800">
              Wishlist & Produk Favorit
            </span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <h1 className="text-2xl font-black text-slate-900">
              Daftar Wishlist Saya
            </h1>

            <Link
              href="/"
              className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-500 hover:text-orange-600 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Lanjut Belanja</span>
            </Link>
          </div>

          {wishlist.length === 0 ? (
            <div className="bg-white p-8 md:p-12 rounded-3xl border border-gray-200 text-center space-y-4 shadow-sm">
              <div className="w-16 h-16 bg-orange-50 rounded-full flex items-center justify-center mx-auto text-orange-500 border border-orange-100">
                <Heart className="w-8 h-8" />
              </div>

              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900">
                  Belum Ada Produk di Wishlist
                </h3>
                <p className="text-xs text-slate-500">
                  Klik ikon love pada produk favoritmu di katalog untuk
                  menyimpannya di sini.
                </p>
              </div>

              <Link
                href="/"
                className="inline-flex items-center space-x-2 bg-orange-600 text-white px-6 py-3 rounded-xl text-xs font-bold hover:bg-orange-500 transition shadow-md"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Eksplorasi Katalog Produk</span>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {wishlist.map((product) => {
                const displayImg = getProductImage(product);

                return (
                  <div
                    key={product.id}
                    className="bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-lg transition flex flex-col justify-between group"
                  >
                    <div className="relative bg-gray-50 h-40 sm:h-48 flex items-center justify-center p-4 border-b border-gray-100 overflow-hidden">
                      <button
                        onClick={() => toggleWishlist(product)}
                        className="absolute top-3 right-3 w-8 h-8 bg-white rounded-full flex items-center justify-center text-red-500 shadow-sm transition hover:scale-105 border border-gray-200 cursor-pointer z-10"
                        title="Hapus dari Wishlist"
                      >
                        <Heart className="w-4 h-4 fill-current" />
                      </button>

                      {displayImg ? (
                        <Image
                          src={displayImg}
                          alt={product.name}
                          fill
                          unoptimized
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                          className="object-cover"
                        />
                      ) : (
                        <div className="text-slate-400 text-xs font-medium">
                          [ Tanpa Foto Produk ]
                        </div>
                      )}
                    </div>

                    <div className="p-4 flex flex-col flex-1 justify-between space-y-4">
                      <div>
                        <span className="text-[11px] text-slate-500">
                          {getCategoryName(product)}
                        </span>

                        <Link href={`/product/${product.id}`}>
                          <h3 className="text-xs font-bold text-slate-900 group-hover:text-orange-600 transition line-clamp-2 leading-relaxed mt-1">
                            {product.name}
                          </h3>
                        </Link>
                      </div>

                      <div className="pt-3 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <p className="text-sm font-black text-orange-600 font-mono">
                          {product.hasVariants && product.minFinalPrice !== product.maxFinalPrice
                            ? `${formatRupiah(product.minFinalPrice ?? Number(product.price))} - ${formatRupiah(product.maxFinalPrice ?? Number(product.price))}`
                            : formatRupiah(product.finalPrice ?? Number(product.price))}
                        </p>

                        {product.hasVariants ? (
                          <Link
                            href={`/product/${product.id}`}
                            className="bg-orange-600 text-white px-3 py-2 rounded-xl text-xs font-medium text-center hover:bg-orange-500 transition shadow-sm"
                          >
                            Pilih Varian
                          </Link>
                        ) : (
                        <button
                          onClick={() => {
                            addToCart({
                              id: product.id,
                              name: product.name,
                              price: Number(product.finalPrice ?? product.price),
                              weight: Number(product.weight || 1000),
                              image: displayImg,
                              quantity: 1,
                              variant: product.variant || "Standard",
                            });

                            showToast(
                              `Berhasil menambahkan ${product.name} ke keranjang!`,
                            );
                          }}
                          className="bg-orange-600 text-white px-3 py-2 rounded-xl text-xs font-medium flex items-center justify-center space-x-1 hover:bg-orange-500 transition shadow-sm cursor-pointer"
                          title="Pindahkan ke Keranjang"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>+ Keranjang</span>
                        </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <Footer />

      {toastMessage && (
        <Toast message={toastMessage} onClose={() => setToastMessage(null)} />
      )}
    </main>
  );
}
