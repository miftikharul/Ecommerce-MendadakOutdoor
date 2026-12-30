export const formatRupiah = (amount: number): string =>
  `Rp ${amount.toLocaleString('id-ID')}`;

export const formatWeight = (gram: number): string =>
  `${(gram / 1000).toLocaleString('id-ID', { maximumFractionDigits: 2 })} kg`;
