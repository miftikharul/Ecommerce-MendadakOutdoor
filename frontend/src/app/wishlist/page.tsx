'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';
import ProductGrid from '@/components/ProductGrid';
import { useWishlist } from '@/context/WishlistContext';
import { useMounted } from '@/hooks/useMounted';
import type { Product } from '@/types';
import { fetchApi } from '@/utils/api';

export default function WishlistPage() {
  const { wishlist } = useWishlist();
  const mounted = useMounted();
  const [latest, setLatest] = useState<Product[] | null>(null);

  // Wishlist menyimpan salinan produk, jadi harga dan stoknya diambil ulang dari toko.
  useEffect(() => {
    let active = true;

    fetchApi('/api/products', { cache: 'no-store' })
      .then((res) => (res.ok ? (res.json() as Promise<Product[]>) : null))
      .then((data) => {
        if (active && Array.isArray(data)) setLatest(data);
      })
      .catch((error) => console.error('Gagal memuat harga terbaru wishlist:', error));

    return () => {
      active = false;
    };
  }, []);

  const products = latest
    ? wishlist.flatMap((saved) => latest.find((product) => product.id === saved.id) ?? [])
    : wishlist;
  const removedCount = wishlist.length - products.length;

  return (
    <>
      <Navbar />
      <main className="wrap min-h-[56vh] pt-6 pb-14 lg:pt-9 lg:pb-20">
        <h1 className="page-title">Wishlist</h1>

        {mounted && products.length > 0 && (
          <>
            <p className="mt-2 mb-6 text-ink-soft">{products.length} produk tersimpan di perangkat ini.</p>
            <ProductGrid products={products} />
          </>
        )}

        {mounted && removedCount > 0 && (
          <p className="mt-8 text-ink-soft">{removedCount} produk yang kamu simpan sudah tidak dijual lagi.</p>
        )}

        {mounted && products.length === 0 && (
          <div className="max-w-[46ch] py-6 text-lg">
            {removedCount === 0 && <p>Belum ada yang disimpan. Ketuk tanda hati di foto produk untuk menyimpannya di sini.</p>}
            <Link href="/" className="btn mt-4">
              Lihat semua produk
            </Link>
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
