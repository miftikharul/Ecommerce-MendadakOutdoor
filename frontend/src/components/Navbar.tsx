'use client';

import Link from 'next/link';
import Image from 'next/image';

interface NavbarProps {
  selectedCategory?: string;
  onSelectCategory?: (category: string) => void;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
}

export default function Navbar({
  searchQuery = '',
  onSearchChange,
}: NavbarProps) {
  return (
    <header className="bg-white text-slate-800 py-4 px-5 sm:px-6 shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row justify-between items-center gap-4">
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <Image
            src="/logo.jpeg"
            alt="Mendadak Outdoor"
            width={150}
            height={45}
            className="h-10 w-auto object-contain"
          />
        </Link>

        <div className="w-full lg:w-1/3 relative">
          <input
            type="text"
            placeholder="Cari peralatan outdoor, tenda, kompor..."
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
            className="w-full bg-gray-50 text-slate-800 placeholder-gray-400 text-sm px-4 py-2.5 rounded-full border border-gray-200 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
          />
          <span className="absolute right-4 top-3 text-gray-400">
            🔍
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          <Link
            href="/tracking"
            className="text-sm text-slate-600 hover:text-orange-600 px-2 py-1.5 transition"
          >
            📦 Cek Pesanan
          </Link>

          <Link
            href="/wishlist"
            className="text-sm text-slate-600 hover:text-orange-600 px-2 py-1.5 transition flex items-center gap-1"
          >
            ❤️ Wishlist
          </Link>

          <Link
            href="/cart"
            className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-full text-sm font-semibold shadow-sm transition flex items-center gap-1.5"
          >
            🛒 Keranjang
          </Link>

          <Link
            href="/admin"
            className="bg-white hover:bg-gray-50 text-slate-600 px-3 py-2 rounded-full text-sm font-semibold border border-gray-200 transition"
          >
            ⚙️ Admin
          </Link>
        </div>
      </div>
    </header>
  );
}
