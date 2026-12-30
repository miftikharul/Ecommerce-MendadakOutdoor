"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import CopyButton from "@/components/CopyButton";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import PaymentInstructions from "@/components/PaymentInstructions";
import { getCartKey, useCart } from "@/context/CartContext";
import { useSiteSettings } from "@/context/SiteSettingsContext";
import { useMounted } from "@/hooks/useMounted";
import { formatRupiah, formatWeight } from "@/lib/format";
import { buildWhatsAppUrl, FALLBACK_WHATSAPP_NUMBER } from "@/lib/whatsapp";
import { fetchApi } from "@/utils/api";

const COURIERS = [
  { id: "jne", name: "JNE" },
  { id: "jnt", name: "J&T Express" },
  { id: "sicepat", name: "SiCepat" },
];

interface LocationOption {
  id: string;
  name?: string;
  label?: string;
}

interface ShippingOption {
  courier: string;
  service: string;
  price: number;
  estimated: string;
}

interface ConfirmedOrder {
  orderCode: string;
  total: number;
  name: string;
  address: string;
  courier: string;
  service: string;
}

interface OrderResponse {
  orderCode?: string;
  error?: string;
}

// Binderbyte mengirim estimasi seperti "1 day" atau "2-3 day".
const formatEstimate = (estimated: string) => {
  const days = estimated.replace(/\s*days?/i, "").trim();
  if (!days) return "";
  return days === "0" ? "tiba hari ini" : `perkiraan ${days} hari`;
};

export default function CheckoutPage() {
  const { cart, clearCart } = useCart();
  const { settings } = useSiteSettings();

  const mounted = useMounted();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  const [searchLocation, setSearchLocation] = useState("");
  const [locationResults, setLocationResults] = useState<LocationOption[]>([]);
  const [selectedDestination, setSelectedDestination] =
    useState<LocationOption | null>(null);

  const [courier, setCourier] = useState("jne");
  const [shippingOptions, setShippingOptions] = useState<ShippingOption[]>([]);
  const [selectedService, setSelectedService] =
    useState<ShippingOption | null>(null);

  const [loadingOngkir, setLoadingOngkir] = useState(false);
  const [loading, setLoading] = useState(false);

  const [confirmedOrder, setConfirmedOrder] =
    useState<ConfirmedOrder | null>(null);

  // Jawaban ongkir yang datang terlambat (kurir sudah diganti) diabaikan.
  const ongkirRequest = useRef(0);

  useEffect(() => {
    const delayDebounce = setTimeout(async () => {
      if (!selectedDestination && searchLocation.trim().length >= 3) {
        try {
          const res = await fetchApi(
            `/api/locations?q=${encodeURIComponent(searchLocation)}`,
          );

          const data: unknown = await res.json();

          setLocationResults(
            Array.isArray(data) ? (data as LocationOption[]) : [],
          );
        } catch (err) {
          console.error("Gagal memuat lokasi:", err);
        }
      } else {
        setLocationResults([]);
      }
    }, 400);

    return () => clearTimeout(delayDebounce);
  }, [searchLocation, selectedDestination]);

  const totalWeightGram = cart.reduce(
    (acc, item) =>
      acc + Number(item.weight || 1000) * Number(item.quantity),
    0,
  );

  const subtotal = cart.reduce(
    (acc, item) =>
      acc + Number(item.price) * Number(item.quantity),
    0,
  );

  const total = subtotal + (selectedService?.price ?? 0);

  const resetOngkir = () => {
    ongkirRequest.current += 1;
    setShippingOptions([]);
    setSelectedService(null);
    setLoadingOngkir(false);
  };

  const handleCheckOngkir = async (destId: string, selectedCourier: string) => {
    resetOngkir();
    const request = ongkirRequest.current;
    setLoadingOngkir(true);

    let options: ShippingOption[] = [];
    try {
      const res = await fetchApi("/api/check-ongkir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destinationId: destId,
          weightGram: totalWeightGram,
          courier: selectedCourier,
        }),
      });

      const data: unknown = await res.json();
      if (res.ok && Array.isArray(data)) options = data as ShippingOption[];
    } catch (err) {
      console.error("Gagal hitung ongkir:", err);
    }

    if (request !== ongkirRequest.current) return;
    setShippingOptions(options);
    setSelectedService(options[0] ?? null);
    setLoadingOngkir(false);
  };

  // Ongkir bergantung pada berat, jadi perubahan isi keranjang harus dihitung ulang.
  const pricedWeight = useRef(totalWeightGram);
  useEffect(() => {
    if (pricedWeight.current === totalWeightGram) return;
    pricedWeight.current = totalWeightGram;
    ongkirRequest.current += 1;
    setSelectedDestination(null);
    setShippingOptions([]);
    setSelectedService(null);
    setLoadingOngkir(false);
  }, [totalWeightGram]);

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (cart.length === 0) return;

    if (!selectedDestination || !selectedService) {
      toast.error("Pilih kecamatan tujuan dan layanan kirim dulu.");
      return;
    }

    setLoading(true);

    try {
      const orderPayload = {
        customerName: name,
        customerPhone: phone,
        shippingAddress: `${address}, ${selectedDestination.name || selectedDestination.label}`,
        destinationId: selectedDestination.id,
        courier: courier,
        serviceType: selectedService.service,
        items: cart.map((item) => ({
          productId: item.id,
          quantity: Number(item.quantity),
          variant: item.variant || "Standard",
          variantId: item.variantId,
        })),
      };

      const res = await fetchApi("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderPayload),
      });

      const responseData = (await res.json()) as OrderResponse;

      if (res.ok) {
        const orderData: ConfirmedOrder = {
          orderCode: responseData.orderCode || "",
          total,
          name,
          address: `${address}, ${selectedDestination.name || selectedDestination.label}`,
          courier: courier.toUpperCase(),
          service: selectedService.service || "Reguler",
        };

        setConfirmedOrder(orderData);
        clearCart();
        window.scrollTo(0, 0);
      } else {
        toast.error(responseData.error || "Pesanan belum bisa dibuat. Coba lagi sebentar lagi.");
      }
    } catch (error) {
      console.error("Error checkout:", error);
      toast.error("Tidak bisa terhubung ke toko. Periksa internetmu, lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  // Begitu keranjang terisi lagi, halaman ini kembali menjadi formulir.
  if (confirmedOrder && cart.length === 0) {
    const waMessage = `Halo Mendadak Outdoor, saya mau konfirmasi pembayaran.\n\nKode pesanan: ${confirmedOrder.orderCode}\nTotal transfer: ${formatRupiah(confirmedOrder.total)}\nNama: ${confirmedOrder.name}\nKurir: ${confirmedOrder.courier} ${confirmedOrder.service}\n\nBukti transfer saya lampirkan.`;

    return (
      <>
        <Navbar />
        <main className="wrap min-h-[56vh] pt-6 pb-14 lg:pt-9 lg:pb-20">
          <div className="max-w-[640px]">
            <h1 className="page-title">Pesanan dibuat, tinggal transfer</h1>
            <p className="mt-2 text-ink-soft">Simpan kode ini untuk mengecek status pesanan dan resinya nanti.</p>

            <div className="my-6 flex flex-wrap items-center gap-x-5 gap-y-3">
              <div>
                <p className="text-[15px] text-ink-soft">Kode pesanan</p>
                <p className="text-[27px] leading-tight font-extrabold tabular-nums">{confirmedOrder.orderCode}</p>
              </div>
              <CopyButton value={confirmedOrder.orderCode}>Salin kode</CopyButton>
            </div>

            <PaymentInstructions
              total={confirmedOrder.total}
              whatsappUrl={buildWhatsAppUrl(settings?.whatsappNumber ?? FALLBACK_WHATSAPP_NUMBER, waMessage)}
            />

            <dl className="mt-6 grid grid-cols-[auto_1fr] border-t border-line [&>*]:border-b [&>*]:border-line [&>*]:py-2.5">
              <dt className="pr-6 text-ink-soft">Penerima</dt>
              <dd className="font-semibold">{confirmedOrder.name}</dd>
              <dt className="pr-6 text-ink-soft">Alamat</dt>
              <dd className="font-semibold">{confirmedOrder.address}</dd>
              <dt className="pr-6 text-ink-soft">Kurir</dt>
              <dd className="font-semibold">
                {confirmedOrder.courier} {confirmedOrder.service}
              </dd>
            </dl>

            <p className="mt-6 flex flex-wrap gap-x-6">
              <Link href="/tracking" className="link py-2">Cek pesanan</Link>
              <Link href="/" className="link py-2">Belanja lagi</Link>
            </p>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const labelClass = "block font-bold";
  const optionClass = (selected: boolean) =>
    `flex min-h-12 cursor-pointer items-center gap-3 rounded-[5px] px-3.5 py-2 has-focus-visible:outline-3 has-focus-visible:outline-brand-deep ${
      selected ? "shadow-[inset_0_0_0_2.5px_var(--color-ink)]" : "shadow-[inset_0_0_0_1.5px_var(--color-line)] hover:bg-lichen"
    }`;

  return (
    <>
      <Navbar />
      <main className="wrap min-h-[56vh] pt-6 pb-14 lg:pt-9 lg:pb-20">
        <h1 className="page-title">Checkout</h1>

        {mounted && cart.length === 0 && (
          <div className="max-w-[46ch] py-6 text-lg">
            <p>Keranjangmu masih kosong, jadi belum ada yang bisa dipesan.</p>
            <Link href="/" className="btn mt-4">Lihat semua produk</Link>
          </div>
        )}

        {mounted && cart.length > 0 && (
          <form
            onSubmit={handleCheckoutSubmit}
            className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,1fr)_370px] lg:gap-14"
          >
            <div className="space-y-9">
              <section className="space-y-4">
                <h2 className="text-xl font-extrabold">Penerima</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className={labelClass}>
                    Nama lengkap
                    <input type="text" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} className="field" />
                  </label>
                  <label className={labelClass}>
                    Nomor WhatsApp
                    <input
                      type="tel"
                      autoComplete="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0812 3456 789"
                      className="field"
                    />
                  </label>
                </div>
              </section>

              <section className="space-y-4">
                <h2 className="text-xl font-extrabold">Alamat</h2>
                <div className="relative">
                  <label className={labelClass}>
                    Kecamatan atau kota
                    <input
                      type="text"
                      autoComplete="off"
                      required
                      value={searchLocation}
                      onChange={(e) => {
                        setSearchLocation(e.target.value);
                        setSelectedDestination(null);
                        resetOngkir();
                      }}
                      placeholder="Ketik minimal 3 huruf, lalu pilih"
                      className="field"
                    />
                  </label>

                  {locationResults.length > 0 && !selectedDestination && (
                    <ul className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-[5px] border-[1.5px] border-ink bg-white">
                      {locationResults.map((loc) => (
                        <li key={loc.id} className="border-b border-line last:border-0">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedDestination(loc);
                              setSearchLocation(loc.name || loc.label || "");
                              setLocationResults([]);
                              handleCheckOngkir(loc.id, courier);
                            }}
                            className="min-h-11 w-full cursor-pointer px-3.5 py-2 text-left hover:bg-lichen"
                          >
                            {loc.name || loc.label}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <label className={labelClass}>
                  Alamat lengkap
                  <textarea
                    autoComplete="street-address"
                    required
                    minLength={5}
                    rows={3}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Jalan, nomor rumah, RT/RW, patokan"
                    className="field h-auto py-2.5"
                  />
                </label>
              </section>

              <section className="space-y-4">
                <h2 className="text-xl font-extrabold">Pengiriman</h2>
                <fieldset>
                  <legend className="mb-2 font-bold">Kurir</legend>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {COURIERS.map(({ id, name: courierName }) => (
                      <label key={id} className={optionClass(courier === id)}>
                        <input
                          type="radio"
                          name="courier"
                          value={id}
                          checked={courier === id}
                          onChange={() => {
                            setCourier(id);
                            if (selectedDestination) handleCheckOngkir(selectedDestination.id, id);
                          }}
                          className="h-4 w-4 accent-ink"
                        />
                        <span className="pt-0.5 font-semibold">{courierName}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <fieldset aria-live="polite">
                  <legend className="mb-2 font-bold">Layanan</legend>
                  {!selectedDestination ? (
                    <p className="text-ink-soft">Pilih kecamatan tujuan dulu, ongkirnya langsung muncul di sini.</p>
                  ) : loadingOngkir ? (
                    <p className="text-ink-soft">Menghitung ongkir...</p>
                  ) : shippingOptions.length === 0 ? (
                    <p className="border-l-4 border-brand-deep bg-[#fdeee6] px-4 py-3">
                      Kurir ini tidak punya layanan ke alamat itu. Coba kurir lain.
                    </p>
                  ) : (
                    <div className="grid gap-2">
                      {shippingOptions.map((option) => (
                        <label key={option.service} className={optionClass(selectedService?.service === option.service)}>
                          <input
                            type="radio"
                            name="service"
                            value={option.service}
                            checked={selectedService?.service === option.service}
                            onChange={() => setSelectedService(option)}
                            className="h-4 w-4 accent-ink"
                          />
                          <span className="flex-1 pt-0.5">
                            <strong>{option.service}</strong>
                            <span className="block text-sm text-ink-soft">{formatEstimate(option.estimated)}</span>
                          </span>
                          <strong className="tabular-nums">{formatRupiah(option.price)}</strong>
                        </label>
                      ))}
                    </div>
                  )}
                </fieldset>
              </section>
            </div>

            <aside className="rounded-md bg-lichen p-5 tabular-nums sm:p-6 lg:sticky lg:top-[88px]">
              <h2 className="mb-2 text-xl font-extrabold">Pesananmu</h2>
              <ul>
                {cart.map((item) => (
                  <li key={getCartKey(item)} className="flex justify-between gap-4 border-b border-line py-2.5">
                    <span>
                      {item.name}
                      <span className="block text-sm text-ink-soft">
                        {item.variantId && `${item.variant}, `}
                        {item.quantity} unit
                      </span>
                    </span>
                    <span className="shrink-0">{formatRupiah(item.price * item.quantity)}</span>
                  </li>
                ))}
              </ul>
              <dl className="pt-2">
                <div className="flex justify-between py-1.5">
                  <dt>Subtotal</dt>
                  <dd>{formatRupiah(subtotal)}</dd>
                </div>
                <div className="flex justify-between py-1.5">
                  <dt>Ongkir ({formatWeight(totalWeightGram)})</dt>
                  <dd>{selectedService ? formatRupiah(selectedService.price) : "Belum dihitung"}</dd>
                </div>
                <div className="mt-2 flex justify-between border-t-[1.5px] border-ink pt-3 text-xl font-extrabold">
                  <dt>Total</dt>
                  <dd>{formatRupiah(total)}</dd>
                </div>
              </dl>
              <button type="submit" disabled={loading} className="btn mt-5 w-full">
                {loading ? "Membuat pesanan..." : "Buat pesanan"}
              </button>
              <p className="mt-3 text-[15px] text-ink-soft">Nomor rekening muncul setelah pesanan dibuat.</p>
            </aside>
          </form>
        )}
      </main>
      <Footer />
    </>
  );
}
