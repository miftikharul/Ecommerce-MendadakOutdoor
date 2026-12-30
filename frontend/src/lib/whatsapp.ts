// Nomor cadangan bila pengaturan situs belum bisa dimuat.
export const FALLBACK_WHATSAPP_NUMBER = '6281225530033';
export const DEFAULT_WHATSAPP_MESSAGE = 'Halo Mendadak Outdoor, saya mau tanya.';

// 6281225530033 -> +62 812-2553-0033
export const formatWhatsAppNumber = (number: string): string => {
  const local = number.replace(/^62/, '');
  const groups = [local.slice(0, 3), local.slice(3, 7), local.slice(7)];
  return `+62 ${groups.filter(Boolean).join('-')}`;
};

// Tautan chat WhatsApp; nama produk (bila ada) disisipkan sebelum titik akhir pesan.
export const buildWhatsAppUrl = (
  number: string,
  message: string,
  productName?: string,
): string => {
  const text = productName
    ? `${message.trim().replace(/[.!?]+$/, '')} tentang ${productName}.`
    : message;

  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
};
