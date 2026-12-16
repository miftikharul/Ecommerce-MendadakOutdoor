const { prisma } = require('../config/env');
const { updateSettingsSchema } = require('../schemas/settings.schema');

const DEFAULT_SETTINGS = {
  whatsappNumber: '6281225530033',
  whatsappMessage: 'Halo Mendadak Outdoor, saya mau tanya.',
  whatsappEnabled: true,
};

// Hanya field publik yang keluar dari API, apa pun isi barisnya.
const toPublic = (row) => ({
  whatsappNumber: row.whatsappNumber,
  whatsappMessage: row.whatsappMessage,
  whatsappEnabled: row.whatsappEnabled,
});

const getPublicSettings = async (req, res) => {
  try {
    const row = await prisma.siteSetting.upsert({
      where: { id: 1 },
      update: {},
      create: { id: 1, ...DEFAULT_SETTINGS },
    });
    res.json(toPublic(row));
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ error: 'Gagal memuat pengaturan.' });
  }
};

const updateSettings = async (req, res) => {
  const parsed = updateSettingsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data pengaturan tidak valid.' });
  }

  try {
    const row = await prisma.siteSetting.upsert({
      where: { id: 1 },
      update: parsed.data,
      create: { id: 1, ...parsed.data },
    });
    res.json(toPublic(row));
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ error: 'Gagal menyimpan pengaturan.' });
  }
};

module.exports = { getPublicSettings, updateSettings };
