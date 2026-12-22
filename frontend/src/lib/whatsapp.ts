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
