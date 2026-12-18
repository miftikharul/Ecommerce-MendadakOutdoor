
'use client';

import type { OrderItem } from '@/types/admin';

interface AdminOrdersProps {
  orders: OrderItem[];
  statusFilter: string;
  searchQuery: string;
  resiInputs: Record<string, string>;
  onStatusFilterChange: (value: string) => void;
  onSearchQueryChange: (value: string) => void;
  onResiChange: (orderId: string, value: string) => void;
  onUpdateStatus: (orderId: string, status: string) => void;
}

const ORDER_STATUSES = [
  'ALL',
  'PENDING',
  'PAID',
  'PROCESSING',
  'SHIPPED',
  'COMPLETED',
  'CANCELLED',
];

const UPDATE_STATUSES = [
  'PAID',
  'PROCESSING',
  'SHIPPED',
  'COMPLETED',
  'CANCELLED',
];

export default function AdminOrders({
  orders,
  statusFilter,
  searchQuery,
  resiInputs,
  onStatusFilterChange,
  onSearchQueryChange,
  onResiChange,
  onUpdateStatus,
}: AdminOrdersProps) {
  return (
    <div className="bg-white p-5 rounded-xl border border-gray-200 space-y-4 text-xs">
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchQueryChange(e.target.value)}
          placeholder="Cari kode/nama..."
          className="flex-1 bg-gray-50 p-2 rounded-lg border border-gray-200 text-slate-900"
        />

        <select
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value)}
          className="bg-gray-50 p-2 rounded-lg border border-gray-200 text-slate-900 cursor-pointer"
        >
          {ORDER_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-3">
        {orders.length === 0 ? (
          <p className="text-center text-slate-500 py-6">
            Tidak ada pesanan ditemukan.
          </p>
        ) : (
          orders.map((order) => (
            <div
              key={order.id}
              className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-3"
            >
              <div className="flex justify-between font-bold">
                <span className="text-orange-400">
                  {order.orderCode}
                </span>
                <span className="text-yellow-400">
                  {order.status}
                </span>
              </div>

              <p className="text-slate-600">
                Pembeli: {order.customerName} ({order.customerPhone}) |
                Total: Rp{' '}
                {Number(order.totalPrice).toLocaleString('id-ID')}
              </p>

              <div className="flex items-center gap-2 pt-2 border-t border-gray-200">
                <input
                  type="text"
                  value={resiInputs[order.id] ?? ''}
                  onChange={(e) =>
                    onResiChange(order.id, e.target.value)
                  }
                  placeholder="Masukkan No. Resi (AWB)..."
                  className="flex-1 bg-white text-slate-900 px-3 py-1.5 rounded border border-gray-200 text-xs focus:outline-none focus:border-orange-500 font-mono"
                />
              </div>

              <div className="flex gap-2 pt-1 flex-wrap items-center">
                <span className="text-slate-500 text-[11px] mr-1">
                  Ubah Status:
                </span>

                {UPDATE_STATUSES.map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => onUpdateStatus(order.id, status)}
                    className={`px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer transition ${
                      order.status === status
                        ? 'bg-orange-600 text-white'
                        : 'bg-gray-100 hover:bg-gray-200 text-slate-600'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
