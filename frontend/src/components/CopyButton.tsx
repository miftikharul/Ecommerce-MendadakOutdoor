'use client';

import { toast } from 'sonner';

export default function CopyButton({ value, children }: { value: string; children: React.ReactNode }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success('Tersalin');
    } catch {
      toast.error('Tidak bisa menyalin otomatis. Tekan lama teksnya untuk menyalin.');
    }
  };

  return (
    <button type="button" onClick={copy} className="btn btn-line">
      {children}
    </button>
  );
}
