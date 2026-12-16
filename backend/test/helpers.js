const path = require('path');

// Env harus siap sebelum modul aplikasi dimuat, karena config/env.js membacanya saat require.
require('dotenv').config({ path: path.join(__dirname, '..', '.env.test') });

if (!process.env.TEST_DATABASE_URL) {
  throw new Error('TEST_DATABASE_URL belum diatur (lihat backend/.env.test).');
}

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
process.env.ALLOWED_ORIGINS = process.env.ALLOWED_ORIGINS || 'http://localhost:3000';
process.env.BINDERBYTE_API_KEY = process.env.BINDERBYTE_API_KEY || 'test-key';
process.env.BINDERBYTE_ORIGIN_ID = process.env.BINDERBYTE_ORIGIN_ID || 'test-origin';

const jwt = require('jsonwebtoken');
const { prisma } = require('../config/env');
const app = require('../app');

const startApp = () =>
  new Promise((resolve) => {
    const server = app.listen(0, () => {
      resolve({
        baseUrl: `http://127.0.0.1:${server.address().port}`,
        close: () => new Promise((done) => server.close(done)),
      });
    });
  });

// Menghapus isi tabel, jadi hanya boleh jalan di database yang namanya berakhiran _test.
const resetDb = async () => {
  const dbName = new URL(process.env.DATABASE_URL).pathname.replace('/', '');
  if (!dbName.endsWith('_test')) {
    throw new Error(`resetDb menolak berjalan di database "${dbName}".`);
  }

  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.product.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.category.deleteMany();
  await prisma.siteSetting.deleteMany();
};

const adminToken = () =>
  jwt.sign({ id: 'test-admin', role: 'ADMIN' }, process.env.JWT_SECRET, { expiresIn: '1h' });

module.exports = { startApp, resetDb, adminToken, prisma };
