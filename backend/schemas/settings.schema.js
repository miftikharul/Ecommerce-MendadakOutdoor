const { z } = require('zod');
const { normalizeWhatsApp } = require('../utils/phone.util');

const updateSettingsSchema = z.object({
  whatsappNumber: z
    .string()
    .transform(normalizeWhatsApp)
    .refine((number) => /^62\d{8,13}$/.test(number), 'Nomor WhatsApp tidak valid. Gunakan format 08xx atau 62xx.'),
  whatsappMessage: z
    .string()
    .trim()
    .min(1, 'Pesan awal wajib diisi.')
    .max(300, 'Pesan awal maksimal 300 karakter.'),
  whatsappEnabled: z.boolean('Status tampil harus berupa true atau false.'),
});

module.exports = { updateSettingsSchema };
