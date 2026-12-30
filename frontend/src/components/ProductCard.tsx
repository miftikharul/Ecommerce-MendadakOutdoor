'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Heart } from 'lucide-react';
import { toast } from 'sonner';
import PriceDisplay from '@/components/PriceDisplay';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { getCoverImage, getRelationName, getStock } from '@/lib/product';
import type { Product } from '@/types';

interface ProductCardProps {
  product: Product;
  // Kartu lebar mengisi baris yang ganjil, terpisah untuk HP (2 kolom) dan laptop (3 kolom).
  wideOnMobile?: boolean;
  wideOnDesktop?: boolean;
}

export default function ProductCard({ product, wideOnMobile = false, wideOnDesktop = false }: ProductCardProps) {
  const router = useRouter();
  const { addToCart } = useCart();
  const { toggleWishlist, isWishlisted } = useWishlist();

  const image = getCoverImage(product);
  const stock = getStock(product);
  const soldOut = stock !== undefined && stock <= 0;
  const saved = isWishlisted(product.id);
  const price = Number(product.finalPrice ?? product.price);
  const facts = [getRelationName(product.brand), soldOut ? 'Stok habis' : stock !== undefined ? `Stok ${stock}` : '']
    .filter(Boolean)
    .join(', ');

  const handleAddToCart = () => {
    addToCart({
      id: product.id,
      name: product.name,
      price,
      weight: Number(product.weight || 1000),
      image,
      variant: product.variant || 'Standard',
      stock,
    });
    toast.success(`${product.name} masuk keranjang`, {
      action: { label: 'Lihat keranjang', onClick: () => router.push('/cart') },
    });
  };

  return (
    <article
      className={`group relative flex flex-col ${wideOnMobile ? 'col-span-2' : ''} ${
        wideOnDesktop ? 'lg:col-span-2' : 'lg:col-span-1'
      }`}
    >
      <div
        className={`relative overflow-hidden rounded-md bg-photo lg:aspect-auto lg:h-[300px] ${
          wideOnMobile ? 'aspect-[16/10]' : 'aspect-square'
        }`}
      >
        {image ? (
          <Image
            src={image}
            alt=""
            fill
            unoptimized
            sizes="(max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.025]"
          />
        ) : (
          <p className="grid h-full place-items-center text-sm text-ink-soft">Belum ada foto</p>
        )}

        {product.discountPercent ? (
          <span className="absolute top-3 left-3 rounded bg-brand px-2 pt-1 pb-0.5 text-sm font-extrabold">
            Hemat {Math.round(product.discountPercent)}%
          </span>
        ) : null}

        <button
          type="button"
          aria-pressed={saved}
          aria-label={`Simpan ${product.name} ke wishlist`}
          onClick={() => {
            toggleWishlist(product);
            toast(saved ? 'Dihapus dari wishlist' : 'Tersimpan di wishlist');
          }}
          className="absolute top-2 right-2 z-10 grid h-11 w-11 cursor-pointer place-items-center rounded-full bg-white"
        >
          <Heart className={`h-[22px] w-[22px] ${saved ? 'fill-brand text-brand-deep' : ''}`} />
        </button>
      </div>

      <h3 className="mt-3 line-clamp-3 text-base leading-tight font-bold sm:text-lg">
        <Link href={`/product/${product.id}`} className="after:absolute after:inset-0">
          {product.name}
        </Link>
      </h3>
      {facts && <p className="mt-0.5 text-sm text-ink-soft">{facts}</p>}

      <div className="mt-1.5 mb-3">
        <PriceDisplay
          finalPrice={product.hasVariants ? Number(product.minFinalPrice ?? price) : price}
          maxPrice={product.hasVariants ? product.maxFinalPrice : undefined}
          originalPrice={Number(product.price)}
        />
      </div>

      {product.hasVariants ? (
        <Link
          href={`/product/${product.id}`}
          className="btn relative mt-auto min-h-11 px-2 text-[15px] sm:self-start sm:px-4"
        >
          {soldOut ? 'Lihat produk' : 'Pilih varian'}
        </Link>
      ) : (
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={soldOut}
          className="btn relative mt-auto min-h-11 px-2 text-[15px] sm:self-start sm:px-4"
        >
          {soldOut ? 'Stok habis' : 'Tambah ke keranjang'}
        </button>
      )}
    </article>
  );
}
