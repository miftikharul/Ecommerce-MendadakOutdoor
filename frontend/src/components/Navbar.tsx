'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Heart, Package, Search, ShoppingCart } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useCatalog } from '@/context/CatalogContext';
import { useWishlist } from '@/context/WishlistContext';
import { useMounted } from '@/hooks/useMounted';

const navLinkClass =
  'relative flex min-h-[46px] min-w-11 items-center justify-center gap-2 rounded-[5px] px-2.5 text-[15px] font-semibold hover:bg-lichen lg:px-3';

function Count({ value }: { value: number }) {
  if (value <= 0) return null;
  return (
    <span className="absolute top-0 right-0 grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 pt-0.5 text-xs font-extrabold tabular-nums lg:static">
      {value}
    </span>
  );
}

// `live` dipakai halaman utama: katalog menyaring hasil selagi pengunjung mengetik.
export default function Navbar({ live = false }: { live?: boolean }) {
  const router = useRouter();
  const mounted = useMounted();
  const { totalItems } = useCart();
  const { totalWishlist } = useWishlist();
  const { searchQuery, setSearchQuery, resetFilters, showResults } = useCatalog();
  const [draft, setDraft] = useState('');

  const handleSearchSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (live) {
      showResults(searchQuery);
      return;
    }

    const query = draft.trim();
    if (!query) return;

    showResults(query);
    setDraft('');
    router.push('/', { scroll: false });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white">
      <div className="wrap grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 py-2 lg:grid-cols-[auto_1fr_auto] lg:gap-x-8 lg:py-2.5">
        <Link
          href="/"
          onNavigate={() => {
            resetFilters();
            window.scrollTo(0, 0);
          }}
          className="w-fit"
        >
          <Image
            src="/logo.jpeg"
            alt="Mendadak Outdoor, ke halaman utama"
            width={922}
            height={357}
            className="h-10 w-auto lg:h-[46px]"
          />
        </Link>

        <form
          onSubmit={handleSearchSubmit}
          role="search"
          className="relative col-span-2 row-start-2 w-full lg:col-span-1 lg:row-start-auto lg:max-w-[460px] lg:justify-self-center"
        >
          <input
            type="text"
            aria-label="Cari produk"
            placeholder="Cari tenda, meja, merek"
            value={live ? searchQuery : draft}
            onChange={(e) => (live ? setSearchQuery : setDraft)(e.target.value)}
            className="field mt-0 h-[46px] pr-12"
          />
          <button type="submit" aria-label="Cari" className="absolute inset-y-0 right-0 grid w-12 cursor-pointer place-items-center">
            <Search className="h-5 w-5" />
          </button>
        </form>

        <nav aria-label="Menu utama" className="flex items-center gap-0.5 lg:gap-1">
          <Link href="/tracking" className={navLinkClass}>
            <Package className="h-[22px] w-[22px]" />
            <span className="sr-only lg:not-sr-only">Cek pesanan</span>
          </Link>
          <Link href="/wishlist" className={navLinkClass}>
            <Heart className="h-[22px] w-[22px]" />
            <span className="sr-only lg:not-sr-only">Wishlist</span>
            <Count value={mounted ? totalWishlist : 0} />
          </Link>
          <Link href="/cart" className={navLinkClass}>
            <ShoppingCart className="h-[22px] w-[22px]" />
            <span className="sr-only lg:not-sr-only">Keranjang</span>
            <Count value={mounted ? totalItems : 0} />
          </Link>
        </nav>
      </div>
    </header>
  );
}
