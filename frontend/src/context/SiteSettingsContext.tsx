'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { API_URL } from '@/lib/api';
import type { SiteSettings } from '@/types';

interface SiteSettingsContextType {
  settings: SiteSettings | null;
  loading: boolean;
  // Nama produk yang sedang dibuka, dipakai untuk pesan WhatsApp otomatis.
  productName: string | undefined;
  setProductName: (name: string | undefined) => void;
}

const SiteSettingsContext = createContext<SiteSettingsContextType | undefined>(undefined);

export function SiteSettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [productName, setProductName] = useState<string | undefined>(undefined);

  useEffect(() => {
    const controller = new AbortController();

    fetch(`${API_URL}/api/settings`, { signal: controller.signal })
      .then((res) => (res.ok ? (res.json() as Promise<SiteSettings>) : null))
      .then((data) => setSettings(data))
      .catch(() => setSettings(null))
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  return (
    <SiteSettingsContext.Provider value={{ settings, loading, productName, setProductName }}>
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSiteSettings() {
  const context = useContext(SiteSettingsContext);
  if (!context) throw new Error('useSiteSettings harus digunakan di dalam SiteSettingsProvider');
  return context;
}

// Dipanggil halaman produk agar tombol WhatsApp menyebut nama produk; dibersihkan saat halaman ditutup.
export function useWhatsAppProduct(name: string | undefined) {
  const { setProductName } = useSiteSettings();

  useEffect(() => {
    setProductName(name);
    return () => setProductName(undefined);
  }, [name, setProductName]);
}
