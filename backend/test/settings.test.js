const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { startApp, resetDb, adminToken, prisma } = require('./helpers');

let server;

before(async () => {
  server = await startApp();
});

beforeEach(resetDb);

after(async () => {
  await server.close();
  await prisma.$disconnect();
});

const getSettings = async () => (await fetch(`${server.baseUrl}/api/settings`)).json();

const putSettings = (body, token = adminToken()) =>
  fetch(`${server.baseUrl}/api/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });

const valid = { whatsappNumber: '081225530033', whatsappMessage: 'Halo, mau tanya stok.', whatsappEnabled: true };

test('GET publik mengembalikan nilai bawaan dan hanya tiga field', async () => {
  const settings = await getSettings();
  assert.deepEqual(settings, {
    whatsappNumber: '6281225530033',
    whatsappMessage: 'Halo Mendadak Outdoor, saya mau tanya.',
    whatsappEnabled: true,
  });
});

test('PUT tanpa token ditolak 401', async () => {
  assert.equal((await putSettings(valid, null)).status, 401);
});

test('PUT menormalkan nomor ke format 62 dan menyimpannya', async () => {
  const res = await putSettings({ ...valid, whatsappNumber: '0812-2553-0033' });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).whatsappNumber, '6281225530033');
  assert.equal((await getSettings()).whatsappMessage, 'Halo, mau tanya stok.');
});

test('PUT dengan nomor atau pesan tidak valid ditolak 400', async () => {
  assert.equal((await putSettings({ ...valid, whatsappNumber: 'abc' })).status, 400);
  assert.equal((await putSettings({ ...valid, whatsappMessage: '   ' })).status, 400);
  assert.equal((await putSettings({ ...valid, whatsappMessage: 'x'.repeat(301) })).status, 400);
  assert.equal((await putSettings({ ...valid, whatsappEnabled: 'ya' })).status, 400);
});

test('saklar tampil tersimpan dan terbaca publik', async () => {
  assert.equal((await putSettings({ ...valid, whatsappEnabled: false })).status, 200);
  assert.equal((await getSettings()).whatsappEnabled, false);
});
