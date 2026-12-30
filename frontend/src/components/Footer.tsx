'use client';

import Link from 'next/link';
import { useCatalog } from '@/context/CatalogContext';
import { useSiteSettings } from '@/context/SiteSettingsContext';
import { STORE_ADDRESS, STORE_EMAIL, STORE_MAP_URL } from '@/lib/store';
import {
  buildWhatsAppUrl,
  DEFAULT_WHATSAPP_MESSAGE,
  FALLBACK_WHATSAPP_NUMBER,
  formatWhatsAppNumber,
} from '@/lib/whatsapp';

// `category` harus sama dengan nama kategori di dashboard admin.
const CATEGORY_LINKS = [
  { label: 'Tenda & shelter', category: 'Tenda' },
  { label: 'Meja & kursi lipat', category: 'Meja' },
  { label: 'Kompor & portable', category: 'Kompor' },
  { label: 'Lampu & lentera', category: 'Lampu' },
];

const linkClass = 'link inline-block py-1.5';
const headingClass = 'mb-1 font-bold';

export default function Footer() {
  const { settings } = useSiteSettings();
  const { showResults } = useCatalog();
  const whatsappNumber = settings?.whatsappNumber ?? FALLBACK_WHATSAPP_NUMBER;
  const whatsappMessage = settings?.whatsappMessage ?? DEFAULT_WHATSAPP_MESSAGE;

  return (
    <footer className="bg-lichen py-10 text-[15px]">
      <div className="wrap grid gap-6 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr] lg:gap-8">
        <div className="sm:col-span-2 lg:col-span-1">
          <h2 className={headingClass}>Mendadak Outdoor</h2>
          <ul className="max-w-[46ch]">
            <li>
              <a href={STORE_MAP_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
                {STORE_ADDRESS}
              </a>
            </li>
            <li>
              <a href={buildWhatsAppUrl(whatsappNumber, whatsappMessage)} target="_blank" rel="noopener noreferrer" className={linkClass}>
                WhatsApp {formatWhatsAppNumber(whatsappNumber)}
              </a>
            </li>
            <li>
              <a href={`mailto:${STORE_EMAIL}`} className={`${linkClass} break-all`}>
                {STORE_EMAIL}
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h2 className={headingClass}>Belanja</h2>
          <ul>
            <li>
              <Link href="/" scroll={false} onNavigate={() => showResults('')} className={linkClass}>
                Semua produk
              </Link>
            </li>
            {CATEGORY_LINKS.map(({ label, category }) => (
              <li key={category}>
                <Link
                  href={`/?kategori=${encodeURIComponent(category)}`}
                  scroll={false}
                  onNavigate={() => showResults('')}
                  className={linkClass}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className={headingClass}>Pesanan</h2>
          <ul>
            <li><Link href="/tracking" className={linkClass}>Cek pesanan dan resi</Link></li>
            <li><Link href="/cart" className={linkClass}>Keranjang</Link></li>
            <li><Link href="/wishlist" className={linkClass}>Wishlist</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
