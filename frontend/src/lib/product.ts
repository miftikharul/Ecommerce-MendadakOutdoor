import { API_URL } from '@/lib/api';
import type { Product } from '@/types';

export const resolveImageUrl = (src?: string | null): string => {
  if (!src) return '';
  return src.startsWith('http') ? src : `${API_URL}${src}`;
};

export const getCoverImage = (product: Pick<Product, 'image' | 'images'>): string =>
  resolveImageUrl(product.image || product.images?.[0]);

export const getRelationName = (value?: string | { name?: string | null } | null): string =>
  (typeof value === 'string' ? value : value?.name)?.trim() ?? '';

// Jumlah stok yang bisa dibeli; undefined bila server tidak mengirim angka stok.
export const getStock = (product: Pick<Product, 'totalStock' | 'stock'>): number | undefined =>
  product.totalStock ?? product.stock ?? undefined;
