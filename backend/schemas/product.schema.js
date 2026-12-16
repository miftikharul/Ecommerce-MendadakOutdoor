const { z } = require('zod');

class InputError extends Error {}

const variantSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, 'Nama varian wajib diisi.'),
  price: z.number().int('Harga varian harus bilangan bulat.').min(0, 'Harga varian tidak boleh negatif.').nullable(),
  weight: z.number().positive('Berat varian harus lebih dari 0.').nullable(),
  stock: z.number().int('Stok varian harus bilangan bulat.').min(0, 'Stok varian tidak boleh negatif.'),
});

// undefined = field tidak dikirim (varian tidak diubah); array = daftar lengkap varian produk.
const parseVariantsField = (raw) => {
  if (raw === undefined || raw === null || raw === '') return undefined;

  let value = raw;
  if (typeof raw === 'string') {
    try {
      value = JSON.parse(raw);
    } catch {
      throw new InputError('Format data varian tidak valid.');
    }
  }

  const result = z.array(variantSchema).safeParse(value);
  if (!result.success) {
    throw new InputError(result.error.issues[0]?.message || 'Data varian tidak valid.');
  }

  const names = result.data.map((variant) => variant.name.toLowerCase());
  if (new Set(names).size !== names.length) {
    throw new InputError('Nama varian tidak boleh kembar dalam satu produk.');
  }

  return result.data;
};

// undefined = tidak dikirim, null = tanpa diskon, selain itu persen dengan 0 < n < 100.
const parseDiscountField = (raw) => {
  if (raw === undefined) return undefined;
  if (raw === null || raw === '') return null;

  const percent = Number(raw);
  if (Number.isNaN(percent)) throw new InputError('Diskon harus berupa angka.');
  if (percent === 0) return null;
  if (percent < 0 || percent >= 100) throw new InputError('Diskon harus di antara 0 dan 100 persen.');
  return percent;
};

module.exports = { InputError, parseVariantsField, parseDiscountField };
