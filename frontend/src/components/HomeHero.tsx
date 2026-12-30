'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCatalog } from '@/context/CatalogContext';
import { useSiteSettings } from '@/context/SiteSettingsContext';
import { buildWhatsAppUrl, DEFAULT_WHATSAPP_MESSAGE, FALLBACK_WHATSAPP_NUMBER } from '@/lib/whatsapp';

export default function HomeHero() {
  const { showResults } = useCatalog();
  const { settings } = useSiteSettings();

  return (
    <section className="bg-lichen">
      <div className="mx-auto grid max-w-[1240px] items-center gap-4 pt-5 lg:grid-cols-[1fr_minmax(0,600px)] lg:gap-16 lg:px-10 lg:pt-0">
        <div className="px-4 sm:px-6 lg:px-0">
          <h1 className="text-[34px] leading-[1.02] font-black tracking-[-0.03em] text-balance lg:text-6xl">
            Mendadak camping akhir pekan ini?
          </h1>
          <p className="mt-2.5 max-w-[44ch] text-base text-ink-soft lg:mt-4 lg:text-lg">
            Tenda keluarga, meja, dan perlengkapan camping. Ongkir langsung terhitung ke alamatmu.
          </p>
          <div className="mt-4 flex gap-2.5 lg:mt-6">
            <Link href="/?kategori=Tenda" scroll={false} onNavigate={() => showResults('')} className="btn flex-1 lg:flex-none">
              Lihat tenda
            </Link>
            <a
              href={buildWhatsAppUrl(
                settings?.whatsappNumber ?? FALLBACK_WHATSAPP_NUMBER,
                settings?.whatsappMessage ?? DEFAULT_WHATSAPP_MESSAGE,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-line flex-1 whitespace-nowrap lg:flex-none"
            >
              Tanya WhatsApp
            </a>
          </div>
        </div>
        <Image
          src="/hero-tenda.webp"
          alt="Tenda keluarga terpasang di hutan pinus dengan meja dan kursi di depannya"
          width={774}
          height={640}
          loading="eager"
          fetchPriority="high"
          sizes="(max-width: 1024px) 100vw, 600px"
          className="h-[200px] w-full object-cover object-[50%_72%] sm:h-[320px] lg:h-[480px]"
        />
      </div>
    </section>
  );
}
