
'use client';

import type { OrderItem } from '@/types/admin';

interface AdminSummaryProps {
  orders: OrderItem[];
  todayStr: string;
}

export default function AdminSummary({
  orders,
  todayStr,
}: AdminSummaryProps) {
  const todayOrders = orders.filter(
    (order) =>
      order.createdAt &&
      order.createdAt.slice(0, 10) === todayStr
  );

  const pendingOrders = orders.filter(
    (order) => order.status === 'PENDING'
  );

  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="bg-white p-4 rounded-xl border border-gray-200">
        <p className="text-[10px] text-slate-500 uppercase">
          Masuk Hari Ini
        </p>
        <h3 className="text-lg font-bold text-slate-900">
          {todayOrders.length} Pesanan
        </h3>
      </div>

      <div className="bg-white p-4 rounded-xl border border-gray-200">
        <p className="text-[10px] text-slate-500 uppercase">
          Pending
        </p>
        <h3 className="text-lg font-bold text-orange-400">
          {pendingOrders.length} Pesanan
        </h3>
      </div>
    </div>
  );
}
