import CopyButton from '@/components/CopyButton';
import { formatRupiah } from '@/lib/format';
import { STORE_BANK } from '@/lib/store';

interface PaymentInstructionsProps {
  total: number;
  whatsappUrl: string;
}

export default function PaymentInstructions({ total, whatsappUrl }: PaymentInstructionsProps) {
  return (
    <section className="rounded-md bg-lichen p-5 sm:p-6">
      <h2 className="mb-1.5 text-xl font-extrabold">Transfer untuk melanjutkan</h2>
      <p>
        {STORE_BANK.name} a.n. {STORE_BANK.holder}
      </p>
      <p className="text-[27px] leading-tight font-extrabold tabular-nums">{STORE_BANK.number}</p>
      <p className="mt-1">
        Jumlah <strong className="tabular-nums">{formatRupiah(total)}</strong>
      </p>
      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
        <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn">
          Kirim bukti di WhatsApp
        </a>
        <CopyButton value={STORE_BANK.number}>Salin nomor rekening</CopyButton>
      </div>
    </section>
  );
}
