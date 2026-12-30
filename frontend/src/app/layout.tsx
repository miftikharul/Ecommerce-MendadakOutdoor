import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Overpass } from 'next/font/google';
import { Toaster } from 'sonner';
import './globals.css';
import { CartProvider } from '@/context/CartContext';
import { WishlistProvider } from '@/context/WishlistContext';
import { SiteSettingsProvider } from '@/context/SiteSettingsContext';
import { CatalogProvider } from '@/context/CatalogContext';
import WhatsAppButton from '@/components/WhatsAppButton';

const overpass = Overpass({
  subsets: ['latin'],
  variable: '--font-overpass',
});

export const metadata: Metadata = {
  title: 'Mendadak Outdoor - Rental & Perlengkapan Outdoor Premium',
  description: 'Penyedia peralatan camping, mendaki, dan outdoor terlengkap.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={overpass.variable}>
      <body className="font-sans antialiased selection:bg-brand selection:text-ink">
        <CartProvider>
          <WishlistProvider>
            <SiteSettingsProvider>
              <CatalogProvider>{children}</CatalogProvider>
              <Toaster
                position="top-center"
                offset={{ top: 76 }}
                mobileOffset={{ top: 124 }}
                toastOptions={{
                  style: { fontFamily: 'var(--font-overpass)', fontSize: 15, background: 'var(--color-ink)', color: '#fff', border: 0 },
                  actionButtonStyle: { background: 'var(--color-brand)', color: 'var(--color-ink)', height: 36, fontSize: 14, fontWeight: 700 },
                }}
              />
              <Suspense fallback={null}>
                <WhatsAppButton />
              </Suspense>
            </SiteSettingsProvider>
          </WishlistProvider>
        </CartProvider>
      </body>
    </html>
  );
}