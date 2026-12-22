
'use client';

import Link from 'next/link';
import type { AdminTab } from '@/types/admin';

interface AdminHeaderProps {
  activeTab: AdminTab;
  orderCount: number;
  onTabChange: (tab: AdminTab) => void;
  onLogout: () => void;
}

export default function AdminHeader({
  activeTab,
  orderCount,
  onTabChange,
  onLogout,
}: AdminHeaderProps) {
  const tabs: { id: AdminTab; label: string }[] = [
    { id: 'products', label: 'Produk' },
    { id: 'orders', label: `Pesanan (${orderCount})` },
    { id: 'master', label: 'Kategori & Brand' },
    { id: 'settings', label: 'Pengaturan' },
  ];

  return (
    <div className="flex flex-wrap justify-between items-center gap-3 border-b border-gray-200 pb-4">
      <h1 className="text-xl font-bold text-slate-900">
        ⚙️ Panel Admin
      </h1>

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              activeTab === tab.id
                ? 'bg-orange-600'
                : 'bg-white'
            }`}
          >
            {tab.label}
          </button>
        ))}

        <Link
          href="/"
          className="bg-gray-100 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center"
        >
          Toko
        </Link>

        <button
          onClick={onLogout}
          className="bg-red-600/80 hover:bg-red-600 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-900 cursor-pointer"
        >
          Keluar
        </button>
      </div>
    </div>
  );
}
