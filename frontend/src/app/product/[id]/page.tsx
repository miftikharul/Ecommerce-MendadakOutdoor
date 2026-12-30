'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import Link from 'next/link';
import { Heart, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';
import QuantityStepper from '@/components/QuantityStepper';
import { API_URL } from '@/lib/api';
import { formatRupiah, formatWeight } from '@/lib/format';
import { getRelationName, resolveImageUrl } from '@/lib/product';
import { buildWhatsAppUrl, DEFAULT_WHATSAPP_MESSAGE, FALLBACK_WHATSAPP_NUMBER } from '@/lib/whatsapp';
import type { Product, ProductVariant } from '@/types';
import Lightbox from '@/components/Lightbox';
import PriceDisplay from '@/components/PriceDisplay';
import { useSiteSettings, useWhatsAppProduct } from '@/context/SiteSettingsContext';

interface ProductDetail {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  stock?: number | null;
  weight?: number | null;
  image?: string | null;
  images?: string[] | null;
  variant?: string | null;
  discountPercent?: number | null;
  finalPrice?: number;
  variants?: ProductVariant[];
  category?: { name?: string } | string | null;
  brand?: { name?: string } | string | null;
}

interface ProductApiResponse {
  success?: boolean;
  id?: string;
  data?: ProductDetail;
}

function ProductDetailContent({ productId }: { productId: string }) {
  const router = useRouter();
  const { settings } = useSiteSettings();

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [quantity, setQuantity] = useState<number>(1);
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [activeImageIndex, setActiveImageIndex] = useState<number>(0);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [lightboxOpen, setLightboxOpen] = useState<boolean>(false);

  const { addToCart } = useCart();
  const { toggleWishlist, isWishlisted } = useWishlist();
  useWhatsAppProduct(product?.name);

  useEffect(() => {
    if (!productId) return;

    let active = true;

    fetch(`${API_URL}/api/products/${productId}`)
      .then((res) => res.json())
      .then((raw: ProductApiResponse & ProductDetail) => {
        if (!active) return;

        const productData = raw.data || (raw.id ? raw : null);
        if (productData && productData.id) {
          setProduct(productData);

          // Varian pertama yang masih ada stoknya terpilih otomatis.
          const initialVariant =
            (productData.variants ?? []).find((variant) => variant.stock > 0) ?? productData.variants?.[0];
          setSelectedVariantId(initialVariant?.id ?? '');
        } else {
          setProduct(null);
        }

        setActiveImageIndex(0);
        setBrokenImages({});
        setQuantity(1);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        console.error('Gagal mengambil detail produk:', err);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [productId]);

  const galleryImages = useMemo(() => {
    if (!product) return [] as string[];
    const rawList: string[] = [];

    if (Array.isArray(product.images)) {
      rawList.push(...product.images.filter((img): img is string => Boolean(img)));
    }
    if (typeof product.image === 'string' && product.image.trim() !== '') {
      rawList.push(product.image.trim());
    }

    const resolved = rawList
      .map((img) => resolveImageUrl(img))
      .filter((url) => url !== '' && !brokenImages[url]);

    return Array.from(new Set(resolved));
  }, [product, brokenImages]);

  if (loading) {
    return <p className="wrap min-h-[70vh] py-16 text-ink-soft">Memuat produk...</p>;
  }

  if (!product) {
    return (
      <div className="wrap min-h-[56vh] py-10">
        <h1 className="page-title">Produk tidak ditemukan</h1>
        <p className="mt-2 max-w-[46ch] text-lg">Produk ini mungkin sudah tidak dijual, atau tautannya salah.</p>
        <Link href="/" className="btn mt-5">
          Lihat semua produk
        </Link>
      </div>
    );
  }

  const productVariants = product.variants ?? [];
  const hasProductVariants = productVariants.length > 0;
  const chosenProductVariant = hasProductVariants
    ? (productVariants.find((variant) => variant.id === selectedVariantId) ?? null)
    : null;
  const unitFinalPrice = chosenProductVariant
    ? chosenProductVariant.finalPrice
    : (product.finalPrice ?? product.price);
  const unitOriginalPrice = chosenProductVariant ? chosenProductVariant.unitPrice : product.price;
  const availableStock = chosenProductVariant
    ? chosenProductVariant.stock
    : hasProductVariants
      ? 0
      : product.stock;

  const hasNumericStock = typeof availableStock === 'number';
  const maxStock = typeof availableStock === 'number' ? Math.max(0, availableStock) : Infinity;
  const isOutOfStock = hasNumericStock && maxStock <= 0;
  const activeImageUrl = galleryImages[activeImageIndex] || galleryImages[0] || '';

  const handleAddToCart = () => {
    if (isOutOfStock) {
      toast.error('Stok produk sedang habis.');
      return;
    }

    const safeQty: number = hasNumericStock ? Math.min(quantity, maxStock) : quantity;
    const finalQty: number = Number(safeQty) || 1;
    const chosenVariant: string =
      chosenProductVariant?.name || product.variant || 'Standard';
    const finalPrice: number = Number(unitFinalPrice) || 0;
    const baseWeight = chosenProductVariant ? chosenProductVariant.unitWeight : product.weight;
    const finalWeight: number =
      typeof baseWeight === 'number' && !Number.isNaN(baseWeight) ? baseWeight : 1000;

    addToCart(
      {
        id: product.id,
        name: product.name,
        price: finalPrice,
        weight: finalWeight,
        image: activeImageUrl,
        variant: chosenVariant,
        variantId: chosenProductVariant?.id,
        stock: hasNumericStock ? maxStock : undefined,
      },
      finalQty,
      chosenVariant
    );

    toast.success(`${product.name} masuk keranjang`, {
      action: { label: 'Lihat keranjang', onClick: () => router.push('/cart') },
    });
  };

  const saved = isWishlisted(product.id);
  const saving = unitOriginalPrice - unitFinalPrice;
  const brandName = getRelationName(product.brand);
  const categoryName = getRelationName(product.category);
  const weight = chosenProductVariant ? chosenProductVariant.unitWeight : product.weight;
  const description = product.description?.trim();
  const whatsappUrl = buildWhatsAppUrl(
    settings?.whatsappNumber ?? FALLBACK_WHATSAPP_NUMBER,
    settings?.whatsappMessage ?? DEFAULT_WHATSAPP_MESSAGE,
    product.name,
  );

  return (
    <div className="wrap pt-4 pb-28 lg:pb-16">
      {lightboxOpen && galleryImages.length > 0 && (
        <Lightbox
          images={galleryImages}
          index={Math.min(activeImageIndex, galleryImages.length - 1)}
          alt={product.name}
          onClose={() => setLightboxOpen(false)}
          onIndexChange={setActiveImageIndex}
        />
      )}

      <button type="button" onClick={() => router.back()} className="link min-h-11 text-[15px] font-semibold">
        Kembali
      </button>

      <div className="mt-1.5 grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-14">
        <div>
          <div className="grid aspect-square max-h-[600px] w-full place-items-center overflow-hidden rounded-md bg-photo">
            {activeImageUrl ? (
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label="Perbesar foto"
                className="h-full min-h-0 w-full cursor-zoom-in"
              >
                <img
                  src={activeImageUrl}
                  alt={`${product.name}, foto ${activeImageIndex + 1}`}
                  onError={() => setBrokenImages((prev) => ({ ...prev, [activeImageUrl]: true }))}
                  className="h-full w-full object-contain"
                />
              </button>
            ) : (
              <p className="text-ink-soft">Belum ada foto</p>
            )}
          </div>

          {galleryImages.length > 1 && (
            <div className="mt-2.5 flex gap-2.5 overflow-x-auto p-[3px]">
              {galleryImages.map((imgUrl, idx) => (
                <button
                  key={imgUrl}
                  type="button"
                  aria-label={`Foto ${idx + 1}`}
                  aria-pressed={activeImageIndex === idx}
                  onClick={() => setActiveImageIndex(idx)}
                  className={`h-[76px] w-[76px] shrink-0 cursor-pointer overflow-hidden rounded-[5px] bg-photo ${
                    activeImageIndex === idx ? 'ring-3 ring-brand' : 'ring-1 ring-line'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt=""
                    onError={() => setBrokenImages((prev) => ({ ...prev, [imgUrl]: true }))}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-[88px]">
          <h1 className="text-[25px] leading-tight font-extrabold tracking-tight text-balance lg:text-4xl">{product.name}</h1>
          {(brandName || categoryName) && (
            <p className="mt-2 text-ink-soft">{[brandName, categoryName].filter(Boolean).join(', ')}</p>
          )}

          <div className="mt-4">
            <PriceDisplay size="lg" finalPrice={unitFinalPrice} originalPrice={unitOriginalPrice} />
            {saving > 0 && product.discountPercent ? (
              <p className="text-[15px] font-bold text-brand-deep tabular-nums">
                Hemat {formatRupiah(saving)} ({Math.round(product.discountPercent)}%)
              </p>
            ) : null}
          </div>

          {hasProductVariants && (
            <div className="mt-6">
              <p className="mb-2 font-bold">Pilih varian</p>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Pilih varian">
                {productVariants.map((variant) => {
                  const soldOut = variant.stock <= 0;
                  const selected = selectedVariantId === variant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={soldOut}
                      onClick={() => {
                        setSelectedVariantId(variant.id);
                        setQuantity(1);
                      }}
                      className={`min-h-12 rounded-[5px] px-4 pt-0.5 font-semibold ${
                        soldOut
                          ? 'cursor-not-allowed bg-lichen text-ink-soft line-through'
                          : selected
                            ? 'cursor-pointer shadow-[inset_0_0_0_2.5px_var(--color-ink)]'
                            : 'cursor-pointer shadow-[inset_0_0_0_1.5px_var(--color-line)] hover:bg-lichen'
                      }`}
                    >
                      {variant.name}
                      {soldOut && <span className="sr-only"> (habis)</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-6 flex items-center gap-2.5">
            <QuantityStepper
              label="Jumlah"
              value={isOutOfStock ? 0 : quantity}
              max={hasNumericStock ? maxStock : undefined}
              onChange={setQuantity}
            />
            <button type="button" onClick={handleAddToCart} disabled={isOutOfStock} className="btn hidden flex-1 lg:inline-flex">
              {isOutOfStock ? 'Stok habis' : 'Tambah ke keranjang'}
            </button>
          </div>

          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn btn-line mt-2.5 hidden w-full lg:inline-flex">
            Tanya produk ini di WhatsApp
          </a>

          <button
            type="button"
            aria-pressed={saved}
            onClick={() => toggleWishlist(product as Product)}
            className="mt-2 inline-flex min-h-11 cursor-pointer items-center gap-2 text-[15px] font-semibold"
          >
            <Heart className={`h-[22px] w-[22px] ${saved ? 'fill-brand text-brand-deep' : ''}`} />
            <span className="link">{saved ? 'Tersimpan di wishlist' : 'Simpan ke wishlist'}</span>
          </button>

          <div className="mt-4 space-y-1.5 border-t border-line pt-4 text-[15px] text-ink-soft">
            <p>
              Stok <strong className="text-ink tabular-nums">{hasNumericStock ? `${maxStock} unit` : 'tersedia'}</strong>
            </p>
            {typeof weight === 'number' && (
              <p>
                Berat kirim <strong className="text-ink">{formatWeight(weight)}</strong>, ongkir dihitung saat checkout
              </p>
            )}
          </div>
        </div>
      </div>

      {description && description !== '-' && (
        <section className="mt-12 max-w-[72ch]">
          <h2 className="mb-3 text-2xl font-extrabold tracking-tight">Tentang produk ini</h2>
          <p className="whitespace-pre-line">{description}</p>
        </section>
      )}

      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-line bg-white px-4 pt-2.5 pb-[max(10px,env(safe-area-inset-bottom))] lg:hidden">
        <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label="Tanya produk ini di WhatsApp" className="btn btn-line w-[52px] shrink-0 px-0">
          <MessageCircle className="h-6 w-6" />
        </a>
        <button type="button" onClick={handleAddToCart} disabled={isOutOfStock} className="btn flex-1">
          {isOutOfStock ? 'Stok habis' : 'Tambah ke keranjang'}
        </button>
      </div>
    </div>
  );
}

function ProductDetailRoute() {
  const params = useParams();

  const productId =
    typeof params?.id === 'string'
      ? params.id
      : Array.isArray(params?.id)
        ? params.id[0]
        : '';

  return (
    <ProductDetailContent
      key={productId}
      productId={productId}
    />
  );
}

export default function ProductDetailPage() {
  return (
    <>
      <Navbar />
      <main>
        <Suspense fallback={<p className="wrap min-h-[70vh] py-16 text-ink-soft">Memuat produk...</p>}>
          <ProductDetailRoute />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
