import ProductCard from '@/components/ProductCard';
import type { Product } from '@/types';

export default function ProductGrid({ products }: { products: Product[] }) {
  const count = products.length;

  return (
    <div className="grid grid-cols-2 gap-x-3.5 gap-y-7 lg:grid-cols-3 lg:gap-x-6 lg:gap-y-9">
      {products.map((product, index) => (
        <ProductCard
          key={product.id}
          product={product}
          wideOnMobile={index === 0 && count > 1 && count % 2 === 1}
          wideOnDesktop={index === 0 && count % 3 === 2}
        />
      ))}
    </div>
  );
}
