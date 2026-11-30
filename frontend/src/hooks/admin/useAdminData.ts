
'use client';

import { useCallback, useState } from 'react';
import type {
  ProductItem,
  OrderItem,
  CategoryItem,
  BrandItem,
} from '@/types/admin';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

interface UseAdminDataOptions {
  getAuthHeaders: () => Record<string, string>;
}

export default function useAdminData({
  getAuthHeaders,
}: UseAdminDataOptions) {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [resiInputs, setResiInputs] = useState<Record<string, string>>({});

  const fetchData = useCallback(
    async (statusFilter: string, searchQuery: string) => {
      try {
        const headers = getAuthHeaders();

        const [prodRes, ordRes, catRes, brandRes] = await Promise.all([
          fetch(`${API_URL}/api/products`, { headers }).catch(() => null),
          fetch(
            `${API_URL}/api/orders?status=${encodeURIComponent(statusFilter)}&search=${encodeURIComponent(searchQuery)}`,
            { headers }
          ).catch(() => null),
          fetch(`${API_URL}/api/categories`, { headers }).catch(() => null),
          fetch(`${API_URL}/api/brands`, { headers }).catch(() => null),
        ]);

        if (prodRes?.ok) {
          const data: ProductItem[] = await prodRes.json();
          setProducts(Array.isArray(data) ? data : []);
        }

        if (ordRes?.ok) {
          const data: OrderItem[] = await ordRes.json();
          const safeOrders = Array.isArray(data) ? data : [];

          setOrders(safeOrders);

          const initialResi: Record<string, string> = {};

          safeOrders.forEach((order) => {
            initialResi[order.id] = order.trackingNumber || '';
          });

          setResiInputs(initialResi);
        }

        if (catRes?.ok) {
          const data: CategoryItem[] = await catRes.json();
          setCategories(Array.isArray(data) ? data : []);
        }

        if (brandRes?.ok) {
          const data: BrandItem[] = await brandRes.json();
          setBrands(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        console.error('Gagal memuat data admin:', error);
      }
    },
    [getAuthHeaders]
  );

  return {
    products,
    orders,
    categories,
    brands,
    resiInputs,
    setResiInputs,
    fetchData,
  };
}
