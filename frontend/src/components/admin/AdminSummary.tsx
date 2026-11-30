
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
      <div className="bg-[#1e293b] p-4 rounded-xl border border-gray-800">
        <p className="text-[10px] text-gray-400 uppercase">
          Masuk Hari Ini
        </p>
        <h3 className="text-lg font-bold text-white">
          {todayOrders.length} Pesanan
        </h3>
      </div>

      <div className="bg-[#1e293b] p-4 rounded-xl border border-gray-800">
        <p className="text-[10px] text-gray-400 uppercase">
          Pending
        </p>
        <h3 className="text-lg font-bold text-orange-400">
          {pendingOrders.length} Pesanan
        </h3>
      </div>
    </div>
  );
}
