'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { API_URL } from '@/lib/api';
import type { SiteSettings } from '@/types';

interface AdminSettingsProps {
  getAuthHeaders: () => Record<string, string>;
  onToast: (message: string) => void;
}

const inputClass = 'w-full bg-gray-50 p-2.5 rounded-lg border border-gray-200 text-slate-900';

export default function AdminSettings({ getAuthHeaders, onToast }: AdminSettingsProps) {
  const [number, setNumber] = useState('');
  const [message, setMessage] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;

    fetch(`${API_URL}/api/settings`)
      .then((res) => (res.ok ? (res.json() as Promise<SiteSettings>) : Promise.reject(new Error('gagal'))))
      .then((data) => {
        if (!active) return;
        setNumber(data.whatsappNumber);
        setMessage(data.whatsappMessage);
        setEnabled(data.whatsappEnabled);
        setLoaded(true);
      })
      .catch(() => {
        if (active) onToast('Gagal memuat pengaturan.');
      });

    return () => {
      active = false;
    };
  }, [onToast]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);

    try {
      const res = await fetch(`${API_URL}/api/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({
          whatsappNumber: number,
          whatsappMessage: message,
          whatsappEnabled: enabled,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setNumber(data.whatsappNumber);
        onToast('Pengaturan berhasil disimpan!');
      } else {
        onToast(data.error || 'Gagal menyimpan pengaturan.');
      }
    } catch {
      onToast('Terjadi kesalahan jaringan saat menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white p-5 rounded-xl border border-gray-200">
      <h2 className="text-xs font-bold uppercase mb-3 text-slate-900">Tombol WhatsApp</h2>

      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        <label className="flex items-center gap-2 text-slate-700">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            disabled={!loaded}
            className="h-4 w-4 accent-orange-500"
          />
          Tampilkan tombol WhatsApp di toko
        </label>

        <div>
          <label htmlFor="settings-wa-number" className="block text-slate-500 mb-1">
            Nomor WhatsApp
          </label>
          <input
            id="settings-wa-number"
            type="text"
            inputMode="tel"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            placeholder="08xxxxxxxxxx atau 62xxxxxxxxxx"
            required
            disabled={!loaded}
            className={inputClass}
          />
          <p className="mt-1 text-[11px] text-gray-500">
            Nomor ini juga dipakai untuk konfirmasi pembayaran di halaman checkout.
          </p>
        </div>

        <div>
          <label htmlFor="settings-wa-message" className="block text-slate-500 mb-1">
            Pesan awal
          </label>
          <textarea
            id="settings-wa-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            maxLength={300}
            required
            disabled={!loaded}
            className={inputClass}
          />
          <p className="mt-1 text-[11px] text-gray-500">
            Di halaman produk, nama produk otomatis ditambahkan di akhir pesan.
          </p>
        </div>

        <button
          type="submit"
          disabled={!loaded || saving}
          className="w-full bg-orange-600 hover:bg-orange-500 py-2.5 rounded-lg font-bold text-white cursor-pointer disabled:opacity-50"
        >
          {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
        </button>
      </form>
    </div>
  );
}
