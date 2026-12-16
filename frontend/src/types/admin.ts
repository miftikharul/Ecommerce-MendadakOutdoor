
import type { ProductVariant } from '@/types';

export interface CategoryItem {
  id: string;
  name: string;
}

export interface BrandItem {
  id: string;
  name: string;
}

export interface ProductItem {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  stock: number;
  weight?: number | null;
  image?: string | null;
  images?: string[] | null;
  variant?: string | null;
  discountPercent?: number | null;
  finalPrice?: number;
  minFinalPrice?: number;
  maxFinalPrice?: number;
  totalStock?: number;
  variants?: ProductVariant[];
  categoryId?: string | null;
  category?: CategoryItem | null;
  brandId?: string | null;
  brand?: BrandItem | null;
}

export interface OrderItem {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  totalPrice: number;
  trackingNumber?: string | null;
  status: string;
  createdAt?: string;
}

export type AdminTab = 'products' | 'orders' | 'master' | 'settings';
