'use client';

import Image from 'next/image';
import Link from 'next/link';
import { toast } from 'sonner';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';
import QuantityStepper from '@/components/QuantityStepper';
import { getCartKey, useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useMounted } from '@/hooks/useMounted';
import { formatRupiah, formatWeight } from '@/lib/format';

export default function CartPage() {
  const { cart, removeFromCart, updateQuantity, totalPrice, totalItems } = useCart();
  const { totalWishlist } = useWishlist();
  const mounted = useMounted();

  const totalWeight = cart.reduce((sum, item) => sum + item.weight * item.quantity, 0);

  return (
    <>
      <Navbar />
      <main className={`wrap min-h-[56vh] pt-6 lg:pt-9 lg:pb-20 ${mounted && cart.length > 0 ? 'pb-32' : 'pb-14'}`}>
        <h1 className="page-title">Keranjang</h1>

        {mounted && cart.length === 0 && (
          <div className="max-w-[46ch] py-6 text-lg">
            <p>
              Keranjangmu masih kosong.
              {totalWishlist > 0 && ` Ada ${totalWishlist} produk di wishlist yang bisa kamu masukkan.`}
            </p>
            <Link href={totalWishlist > 0 ? '/wishlist' : '/'} className="btn mt-4">
              {totalWishlist > 0 ? 'Buka wishlist' : 'Lihat semua produk'}
            </Link>
          </div>
        )}

        {mounted && cart.length > 0 && (
          <div className="mt-5 grid grid-cols-[minmax(0,1fr)] items-start gap-7 lg:grid-cols-[minmax(0,1fr)_370px] lg:gap-14">
            <ul className="border-t border-line">
              {cart.map((item) => {
                const key = getCartKey(item);
                const atLimit = item.stock !== undefined && item.quantity >= item.stock;

                return (
                  <li key={key} className="grid grid-cols-[88px_minmax(0,1fr)] gap-3.5 border-b border-line py-5 sm:grid-cols-[120px_minmax(0,1fr)] sm:gap-5">
                    <div className="relative aspect-square h-fit overflow-hidden rounded-[5px] bg-photo">
                      {item.image && <Image src={item.image} alt="" fill unoptimized sizes="120px" className="object-cover" />}
                    </div>
                    <div>
                      <h2 className="leading-snug font-bold sm:text-lg">
                        <Link href={`/product/${item.id}`} className="hover:underline">
                          {item.name}
                        </Link>
                      </h2>
                      <p className="text-sm text-ink-soft">
                        {item.variantId && `${item.variant}, `}
                        {formatRupiah(item.price)} per unit
                        {atLimit && `. Stok tinggal ${item.stock}`}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                        <div className="flex items-center gap-4">
                          <QuantityStepper
                            label={`Jumlah ${item.name}`}
                            value={item.quantity}
                            max={item.stock}
                            onChange={(quantity) => updateQuantity(key, quantity)}
                          />
                          <button
                            type="button"
                            aria-label={`Hapus ${item.name}`}
                            onClick={() => {
                              removeFromCart(key);
                              toast(`${item.name} dihapus dari keranjang`);
                            }}
                            className="link min-h-11 text-[15px] text-ink-soft"
                          >
                            Hapus
                          </button>
                        </div>
                        <strong className="tabular-nums">{formatRupiah(item.price * item.quantity)}</strong>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <aside className="rounded-md bg-lichen p-6 tabular-nums lg:sticky lg:top-[88px]">
              <h2 className="mb-2 text-xl font-extrabold">Ringkasan</h2>
              <dl>
                <div className="flex justify-between py-1.5">
                  <dt>{totalItems} barang</dt>
                  <dd>{formatRupiah(totalPrice)}</dd>
                </div>
                <div className="flex justify-between py-1.5">
                  <dt>Berat kirim</dt>
                  <dd>{formatWeight(totalWeight)}</dd>
                </div>
                <div className="mt-2 flex justify-between border-t-[1.5px] border-ink pt-3 text-xl font-extrabold">
                  <dt>Subtotal</dt>
                  <dd>{formatRupiah(totalPrice)}</dd>
                </div>
              </dl>
              <p className="mt-1 text-[15px] text-ink-soft">Ongkir muncul setelah alamat diisi.</p>
              <Link href="/checkout" className="btn mt-4 hidden w-full lg:inline-flex">
                Lanjut ke checkout
              </Link>
            </aside>
          </div>
        )}
      </main>
      <Footer />

      {mounted && cart.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-line bg-white px-4 pt-2.5 pb-[max(10px,env(safe-area-inset-bottom))] lg:hidden">
          <p className="flex-1 text-sm leading-tight text-ink-soft">
            Subtotal
            <strong className="block text-lg text-ink tabular-nums">{formatRupiah(totalPrice)}</strong>
          </p>
          <Link href="/checkout" className="btn">
            Lanjut ke checkout
          </Link>
        </div>
      )}
    </>
  );
}
