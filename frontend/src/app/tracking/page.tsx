
'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import CopyButton from '@/components/CopyButton';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';
import PaymentInstructions from '@/components/PaymentInstructions';
import { useSiteSettings } from '@/context/SiteSettingsContext';
import { formatRupiah } from '@/lib/format';
import { buildWhatsAppUrl, FALLBACK_WHATSAPP_NUMBER } from '@/lib/whatsapp';
import { fetchApi } from '@/utils/api';

const COURIERS = [
  { id: 'jne', name: 'JNE Express' },
  { id: 'jnt', name: 'J&T Express' },
  { id: 'sicepat', name: 'SiCepat' },
  { id: 'sentral', name: 'Sentral Cargo' },
  { id: 'jnt_cargo', name: 'J&T Cargo' },
];

const STEPS = [
  { status: 'PENDING', label: 'Menunggu pembayaran' },
  { status: 'PAID', label: 'Pembayaran diterima' },
  { status: 'PROCESSING', label: 'Dikemas' },
  { status: 'SHIPPED', label: 'Dikirim' },
  { status: 'COMPLETED', label: 'Selesai' },
];

const normalizePhoneInput = (raw: string) => {
  let cleaned = raw.replace(/[\s\-()]/g, '').trim();

  if (cleaned.startsWith('+')) {
    cleaned = cleaned.slice(1);
  }

  if (cleaned.startsWith('08')) {
    cleaned = '62' + cleaned.slice(1);
  }

  return cleaned;
};

interface LocalOrderItem {
  productName: string;
  variant: string;
  quantity: number;
  price: number;
}

interface LocalOrder {
  orderCode: string;
  createdAt: string;
  status: string;
  trackingNumber?: string | null;
  totalPrice?: number;
  shippingCost?: number;
  items?: LocalOrderItem[];
}

interface TrackingHistoryItem {
  date: string;
  desc: string;
  location?: string | null;
}

interface TrackingResponse {
  summary?: {
    courier?: string;
    waybill?: string;
    status?: string;
  };
  history?: TrackingHistoryItem[];
}

interface ApiErrorResponse {
  message?: string;
  error?: string;
}

interface LocalOrderResponse {
  data?: LocalOrder[];
}

function OrderSteps({ current }: { current: number }) {
  return (
    <ol className="mt-6 grid lg:grid-cols-5">
      {STEPS.map(({ status, label }, index) => {
        const done = index < current;
        const active = index === current;
        const last = index === STEPS.length - 1;
        return (
          <li
            key={status}
            aria-current={active ? 'step' : undefined}
            className={`relative pb-5 pl-8 leading-snug last:pb-0 lg:pt-7 lg:pr-2.5 lg:pb-0 lg:pl-0 ${
              active ? 'font-bold' : done ? '' : 'text-ink-soft'
            }`}
          >
            {!last && (
              <span
                aria-hidden
                className={`absolute top-2.5 -bottom-1 left-[7px] w-1 lg:top-[7px] lg:right-0 lg:bottom-auto lg:left-0 lg:h-1 lg:w-auto ${
                  done ? 'bg-pine' : 'bg-line'
                }`}
              />
            )}
            <span
              aria-hidden
              className={`absolute top-0.5 left-0 h-[18px] w-[18px] rounded-full border-4 lg:top-0 ${
                active ? 'border-brand bg-white ring-4 ring-[#fbd9c8]' : done ? 'border-pine bg-pine' : 'border-line bg-white'
              }`}
            />
            {label}
          </li>
        );
      })}
    </ol>
  );
}

export default function TrackingPage() {
  const { settings } = useSiteSettings();
  const resultRef = useRef<HTMLElement>(null);
  const [orderCode, setOrderCode] = useState('');
  const [waybill, setWaybill] = useState('');
  const [phone, setPhone] = useState('');
  const [searchType, setSearchType] = useState<'live' | 'local'>('local');
  const [selectedCourier, setSelectedCourier] = useState('jne');
  const [trackingData, setTrackingData] =
    useState<TrackingResponse | null>(null);
  const [localOrder, setLocalOrder] = useState<LocalOrder | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (localOrder || trackingData) resultRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [localOrder, trackingData]);

  const switchType = (type: 'live' | 'local') => {
    setSearchType(type);
    setErrorMessage('');
    setTrackingData(null);
    setLocalOrder(null);
  };

  const handleTracking = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');
    setTrackingData(null);
    setLocalOrder(null);

    try {
      if (searchType === 'live') {
        if (!waybill.trim()) {
          setErrorMessage('Isi nomor resinya dulu.');
          setLoading(false);
          return;
        }

        const res = await fetchApi(
          `/api/track-resi?courier=${selectedCourier}&awb=${encodeURIComponent(waybill.trim())}`
        );

        const result = (await res.json()) as TrackingResponse &
          ApiErrorResponse;

        if (res.ok) {
          setTrackingData(result);
        } else {
          setErrorMessage(
            'Resi tidak ditemukan. Pastikan kurirnya benar. Resi baru biasanya terbaca setelah paket dipindai kurir.'
          );
        }
      } else {
        const normalizedPhone = normalizePhoneInput(phone);

        if (!orderCode.trim() || !normalizedPhone) {
          setErrorMessage(
            'Isi kode pesanan dan nomor WhatsApp yang dipakai waktu memesan.'
          );
          setLoading(false);
          return;
        }

        const res = await fetchApi(
          `/api/orders/track-local?query=${encodeURIComponent(orderCode.trim().toUpperCase())}&phone=${encodeURIComponent(normalizedPhone)}`
        );

        const result = (await res.json()) as
          | LocalOrder[]
          | ApiErrorResponse
          | LocalOrderResponse;

        if (res.ok) {
          let orders: LocalOrder[] = [];

          if (Array.isArray(result)) {
            orders = result;
          } else if ('data' in result && Array.isArray(result.data)) {
            orders = result.data;
          }

          if (orders.length > 0) {
            setLocalOrder(orders[0]);
          } else {
            setErrorMessage(
              'Pesanan tidak ditemukan. Kode dan nomor WhatsApp harus sama dengan waktu memesan.'
            );
          }
        } else {
          const apiError = result as ApiErrorResponse;

          setErrorMessage(
            apiError.error || 'Pesanan belum bisa dicek. Coba lagi sebentar lagi.'
          );
        }
      }
    } catch (err) {
      console.error(err);
      setErrorMessage('Tidak bisa terhubung ke toko. Periksa internetmu, lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const stepIndex = localOrder ? STEPS.findIndex(({ status }) => status === localOrder.status) : -1;
  const cancelled = localOrder?.status === 'CANCELLED';
  // API mengirim "-" bila admin belum mengisi resi.
  const hasWaybill = Boolean(localOrder?.trackingNumber && localOrder.trackingNumber !== '-');
  const orderWhatsAppUrl = buildWhatsAppUrl(
    settings?.whatsappNumber ?? FALLBACK_WHATSAPP_NUMBER,
    `Halo Mendadak Outdoor, saya mau tanya pesanan ${localOrder?.orderCode ?? ''}.`,
  );
  const formClass = 'mt-5 grid max-w-[820px] items-end gap-3.5 lg:grid-cols-[1fr_1fr_auto]';

  return (
    <>
      <Navbar />
      <main className="wrap min-h-[60vh] pt-6 pb-14 lg:pt-9 lg:pb-20">
        <h1 className="page-title">Cek pesanan</h1>
        <p className="mt-2 max-w-[58ch] text-ink-soft">
          Kode pesanan muncul setelah checkout. Pakai nomor WhatsApp yang kamu isi waktu memesan.
        </p>

        <div className="mt-5 flex gap-1 border-b border-line">
          {(
            [
              ['local', 'Kode pesanan'],
              ['live', 'Nomor resi'],
            ] as const
          ).map(([type, label]) => (
            <button
              key={type}
              type="button"
              aria-pressed={searchType === type}
              onClick={() => switchType(type)}
              className={`-mb-px min-h-[46px] flex-1 cursor-pointer border-b-[3px] px-4 pt-0.5 font-bold lg:flex-none ${
                searchType === type ? 'border-brand' : 'border-transparent text-ink-soft hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={handleTracking} noValidate className={formClass}>
          {searchType === 'local' ? (
            <>
              <label className="font-bold">
                Kode pesanan
                <input
                  type="text"
                  autoComplete="off"
                  autoCapitalize="characters"
                  placeholder="MO-261230-0001"
                  value={orderCode}
                  onChange={(e) => setOrderCode(e.target.value)}
                  className="field"
                />
              </label>
              <label className="font-bold">
                Nomor WhatsApp
                <input
                  type="tel"
                  autoComplete="tel"
                  placeholder="0812 3456 789"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="field"
                />
              </label>
            </>
          ) : (
            <>
              <label className="font-bold">
                Kurir
                <select value={selectedCourier} onChange={(e) => setSelectedCourier(e.target.value)} className="field cursor-pointer">
                  {COURIERS.map(({ id, name }) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="font-bold">
                Nomor resi
                <input
                  type="text"
                  autoComplete="off"
                  placeholder="Nomor dari kurir"
                  value={waybill}
                  onChange={(e) => setWaybill(e.target.value)}
                  className="field"
                />
              </label>
            </>
          )}
          <button type="submit" disabled={loading} className="btn min-h-[50px]">
            {loading ? 'Mencari...' : searchType === 'local' ? 'Cek pesanan' : 'Lacak paket'}
          </button>
        </form>

        {errorMessage && (
          <p role="alert" className="mt-5 max-w-[820px] border-l-4 border-brand-deep bg-[#fdeee6] px-4 py-3">
            {errorMessage}
          </p>
        )}

        {localOrder && (
          <section ref={resultRef} className="scroll-mt-[120px] pt-8 lg:scroll-mt-[70px]">
            <h2 className="text-2xl font-extrabold tracking-tight lg:text-3xl">
              {cancelled ? 'Dibatalkan' : (STEPS[stepIndex]?.label ?? localOrder.status)}
            </h2>
            <p className="mt-1 text-ink-soft tabular-nums">
              {localOrder.orderCode}, dibuat{' '}
              {new Date(localOrder.createdAt).toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' })}
            </p>

            {stepIndex >= 0 && <OrderSteps current={stepIndex} />}

            <div className="mt-8 grid grid-cols-[minmax(0,1fr)] items-start gap-7 lg:grid-cols-2 lg:gap-14">
              {localOrder.status === 'PENDING' ? (
                <PaymentInstructions total={localOrder.totalPrice ?? 0} whatsappUrl={orderWhatsAppUrl} />
              ) : (
                <section className="rounded-md bg-lichen p-5 sm:p-6">
                  {cancelled ? (
                    <>
                      <h3 className="mb-1.5 text-xl font-extrabold">Pesanan ini dibatalkan</h3>
                      <p>Kalau kamu merasa tidak membatalkan, atau sudah telanjur transfer, hubungi toko.</p>
                    </>
                  ) : hasWaybill ? (
                    <>
                      <h3 className="text-xl font-extrabold">Nomor resi</h3>
                      <p className="text-[27px] leading-tight font-extrabold break-all tabular-nums">{localOrder.trackingNumber}</p>
                    </>
                  ) : (
                    <>
                      <h3 className="mb-1.5 text-xl font-extrabold">Resi belum ada</h3>
                      <p>Nomor resi muncul di sini setelah barang diserahkan ke kurir.</p>
                    </>
                  )}
                  <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
                    {hasWaybill && !cancelled ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setWaybill(localOrder.trackingNumber ?? '');
                            switchType('live');
                          }}
                          className="btn"
                        >
                          Lacak paket ini
                        </button>
                        <CopyButton value={localOrder.trackingNumber ?? ''}>Salin resi</CopyButton>
                      </>
                    ) : (
                      <a href={orderWhatsAppUrl} target="_blank" rel="noopener noreferrer" className="btn">
                        Tanya di WhatsApp
                      </a>
                    )}
                    {cancelled && (
                      <Link href="/" className="btn btn-line">
                        Belanja lagi
                      </Link>
                    )}
                  </div>
                </section>
              )}

              <section>
                <h3 className="mb-1 text-xl font-extrabold">Isi pesanan</h3>
                <ul className="tabular-nums">
                  {localOrder.items?.map((item, idx) => (
                    <li key={idx} className="flex justify-between gap-4 border-b border-line py-2.5">
                      <span>
                        <strong>{item.productName}</strong>
                        <span className="block text-sm text-ink-soft">
                          {item.variant && item.variant !== 'Standard' && `${item.variant}, `}
                          {item.quantity} unit
                        </span>
                      </span>
                      <span className="shrink-0">{formatRupiah(item.price * item.quantity)}</span>
                    </li>
                  ))}
                  {localOrder.shippingCost !== undefined && (
                    <li className="flex justify-between border-b border-line py-2.5">
                      <span>Ongkir</span>
                      <span>{formatRupiah(localOrder.shippingCost)}</span>
                    </li>
                  )}
                  <li className="flex justify-between py-2.5 text-lg font-extrabold">
                    <span>Total</span>
                    <span>{formatRupiah(localOrder.totalPrice ?? 0)}</span>
                  </li>
                </ul>
              </section>
            </div>
          </section>
        )}

        {trackingData && (
          <section ref={resultRef} className="scroll-mt-[120px] pt-8 lg:scroll-mt-[70px]">
            <h2 className="text-2xl font-extrabold tracking-tight lg:text-3xl">
              {trackingData.summary?.status || 'Riwayat paket'}
            </h2>
            <p className="mt-1 text-ink-soft tabular-nums">
              {trackingData.summary?.courier}, resi {trackingData.summary?.waybill || waybill}
            </p>
            <ol className="mt-6 max-w-[640px]">
              {trackingData.history?.map((item, idx) => (
                <li key={idx} className="relative ml-2 border-l-[3px] border-line pb-5 pl-7 last:border-transparent last:pb-0">
                  <span
                    aria-hidden
                    className={`absolute top-1 -left-[10px] h-[17px] w-[17px] rounded-full ${idx === 0 ? 'bg-brand' : 'bg-line'}`}
                  />
                  <p className={idx === 0 ? 'font-extrabold' : 'font-semibold'}>{item.desc}</p>
                  <p className="text-[15px] text-ink-soft">{[item.date, item.location].filter(Boolean).join(', ')}</p>
                </li>
              ))}
            </ol>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
