const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { startApp, resetDb, adminToken, prisma } = require('./helpers');

let server;
let png;
const savedImages = [];

const authHeaders = () => ({ Authorization: `Bearer ${adminToken()}` });

const sendProduct = async (method, urlPath, fields, imageCount = 0) => {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.append(key, value);
  for (let i = 0; i < imageCount; i++) {
    form.append('images', new Blob([png], { type: 'image/png' }), `foto-${i}.png`);
  }
  const res = await fetch(`${server.baseUrl}${urlPath}`, { method, headers: authHeaders(), body: form });
  const body = await res.json().catch(() => ({}));
  (body.product?.images || []).forEach((img) => savedImages.push(img));
  return { status: res.status, body };
};

const baseFields = { name: 'Tenda Village 13', description: 'Tenda keluarga', price: '230000', stock: '0', weight: '1000' };
const twoVariants = JSON.stringify([
  { name: 'Tenda', price: null, weight: null, stock: 3 },
  { name: 'Tenda + Alas', price: 485000, weight: 2500, stock: 2 },
]);

const getProduct = async (id) => (await fetch(`${server.baseUrl}/api/products/${id}`)).json();

before(async () => {
  png = await sharp({ create: { width: 4, height: 4, channels: 3, background: '#888' } }).png().toBuffer();
  server = await startApp();
});

beforeEach(resetDb);

after(async () => {
  await server.close();
  await prisma.$disconnect();
  for (const img of savedImages) fs.rmSync(path.join(__dirname, '..', img), { force: true });
});

test('produk dengan varian dan diskon mengembalikan harga dan stok turunan', async () => {
  const created = await sendProduct('POST', '/api/products', { ...baseFields, variants: twoVariants, discountPercent: '50' });
  assert.equal(created.status, 201);

  const product = await getProduct(created.body.product.id);
  assert.equal(product.hasVariants, true);
  assert.equal(product.minFinalPrice, 115000);
  assert.equal(product.maxFinalPrice, 242500);
  assert.equal(product.totalStock, 5);
  assert.deepEqual(product.variants.map((v) => v.name), ['Tenda', 'Tenda + Alas']);
});

test('input varian dan diskon yang salah ditolak 400', async () => {
  const dupes = JSON.stringify([{ name: 'Tenda', price: null, weight: null, stock: 1 }, { name: 'tenda', price: null, weight: null, stock: 1 }]);
  assert.equal((await sendProduct('POST', '/api/products', { ...baseFields, variants: dupes })).status, 400);
  assert.equal((await sendProduct('POST', '/api/products', { ...baseFields, variants: 'not-json' })).status, 400);
  assert.equal((await sendProduct('POST', '/api/products', { ...baseFields, discountPercent: '100' })).status, 400);
  assert.equal((await sendProduct('POST', '/api/products', { ...baseFields, discountPercent: '-5' })).status, 400);
  assert.equal(await prisma.product.count(), 0);
});

test('diskon 0 atau kosong berarti tanpa diskon', async () => {
  const created = await sendProduct('POST', '/api/products', { ...baseFields, discountPercent: '0' });
  assert.equal(created.status, 201);
  assert.equal((await getProduct(created.body.product.id)).discountPercent, null);
});

test('PUT: diskon kosong menghapus diskon, tanpa field variants varian tidak berubah', async () => {
  const created = await sendProduct('POST', '/api/products', { ...baseFields, variants: twoVariants, discountPercent: '50' });
  const id = created.body.product.id;

  const updated = await sendProduct('PUT', `/api/products/${id}`, { ...baseFields, discountPercent: '' });
  assert.equal(updated.status, 200);

  const product = await getProduct(id);
  assert.equal(product.discountPercent, null);
  assert.equal(product.variants.length, 2);
});

test('PUT: varian disinkronkan berdasarkan id, baris baru dibuat, baris hilang dihapus', async () => {
  const created = await sendProduct('POST', '/api/products', { ...baseFields, variants: twoVariants });
  const id = created.body.product.id;
  const first = (await getProduct(id)).variants[0];

  const next = JSON.stringify([
    { id: first.id, name: 'Tenda Saja', price: null, weight: null, stock: 9 },
    { name: 'Lampu Tenda', price: 90000, weight: null, stock: 4 },
  ]);
  assert.equal((await sendProduct('PUT', `/api/products/${id}`, { ...baseFields, variants: next })).status, 200);

  const product = await getProduct(id);
  assert.deepEqual(product.variants.map((v) => v.name), ['Tenda Saja', 'Lampu Tenda']);
  assert.equal(product.variants[0].id, first.id);
  assert.equal(product.variants[0].stock, 9);
});

test('PUT: variants kosong menghapus semua varian yang belum pernah dipesan', async () => {
  const created = await sendProduct('POST', '/api/products', { ...baseFields, variants: twoVariants });
  const id = created.body.product.id;
  assert.equal((await sendProduct('PUT', `/api/products/${id}`, { ...baseFields, variants: '[]' })).status, 200);
  assert.equal((await getProduct(id)).hasVariants, false);
});

test('PUT: varian yang sudah pernah dipesan tidak boleh dihapus (409) dan perubahan dibatalkan', async () => {
  const created = await sendProduct('POST', '/api/products', { ...baseFields, variants: twoVariants });
  const id = created.body.product.id;
  const variant = (await getProduct(id)).variants[0];

  const order = await prisma.order.create({
    data: { orderCode: 'MO-TEST-0001', customerName: 'A', customerPhone: '628123', shippingAddress: 'Jl. Contoh 1', totalPrice: 1, shippingCost: 0 },
  });
  await prisma.orderItem.create({
    data: { orderId: order.id, productId: id, variantId: variant.id, quantity: 1, price: 1, productName: 'x', variant: variant.name },
  });

  const res = await sendProduct('PUT', `/api/products/${id}`, { ...baseFields, name: 'Nama Baru', variants: '[]' });
  assert.equal(res.status, 409);
  assert.match(res.body.error, /sudah pernah dipesan/);

  const product = await getProduct(id);
  assert.equal(product.variants.length, 2);
  assert.equal(product.name, baseFields.name);
});

test('batas foto: 20 diterima, 21 ditolak dengan pesan (bukan 500)', async () => {
  const ok = await sendProduct('POST', '/api/products', baseFields, 20);
  assert.equal(ok.status, 201);
  assert.equal(ok.body.product.images.length, 20);

  const tooMany = await sendProduct('POST', '/api/products', baseFields, 21);
  assert.equal(tooMany.status, 400);
  assert.match(tooMany.body.error, /batas/i);
});
