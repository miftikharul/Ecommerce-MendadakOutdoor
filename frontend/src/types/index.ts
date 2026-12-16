export interface ProductVariant {
  id: string;
  name: string;
  price?: number | null;
  weight?: number | null;
  stock: number;
  unitPrice: number;
  finalPrice: number;
  unitWeight: number;
}

export interface SiteSettings {
  whatsappNumber: string;
  whatsappMessage: string;
  whatsappEnabled: boolean;
}

export interface Product {
  id: string | number;
  name: string;
  discountPercent?: number | null;
  finalPrice?: number;
  minFinalPrice?: number;
  maxFinalPrice?: number;
  totalStock?: number;
  hasVariants?: boolean;
  variants?: ProductVariant[];
  slug?: string;
  description?: string | null;
  price: number;
  stock?: number | null;
  weight?: number | null;
  brand?: string | null;
  variant?: string | null;
  images?: string[] | null;
  image?: string | null;
  category?: string | { name?: string } | null;
  createdAt?: string;
}

export interface CartItem {
  id: string | number;
  name: string;
  price: number;
  image?: string;
  quantity: number;
  variant: string;
}

export interface OrderItem {
  productId: string | number;
  name: string;
  price: number;
  quantity: number;
  variant: string;
}

export interface Order {
  id?: string | number;
  orderCode?: string;
  name: string;
  phone: string;
  address: string;
  city: string;
  courier: string;
  shippingCost: number;
  subtotal: number;
  total: number;
  status?: string;
  trackingNumber?: string;
  items: OrderItem[];
}