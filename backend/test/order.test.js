const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { startApp, resetDb, adminToken, prisma } = require('./helpers');

let server;
let realFetch;
let shippingBodies;

before(async () => {
  server = await startApp();
  realFetch = global.fetch;
  // Ongkir Binderbyte dipalsukan; request ke server uji tetap memakai fetch asli.
  global.fetch = async (url, init) => {
    if (String(url).startsWith('https://api.binderbyte.com')) {
      shippingBodies.push(Object.fromEntries(new URLSearchParams(init.body)));
      return {
        json: async () => ({ code: '200', data: { results: [{ costs: [{ service: 'REG', price: 10000 }] }] } }),
      };
    }
    return realFetch(url, init);
  };
});

beforeEach(async () => {
  shippingBodies = [];
  await resetDb();
});

after(async () => {
  global.fetch = realFetch;
  await server.close();
  await prisma.$disconnect();
});

const createProduct = (data) => prisma.product.create({ data, include: { variants: true } });

const checkout = async (items) => {
  const res = await fetch(`${server.baseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: 'Budi',
      customerPhone: '081234567890',
      shippingAddress: 'Jl. Contoh No. 1, Jakarta',
      items,
      destinationId: '123',
      courier: 'jne',
      serviceType: 'REG',
    }),
  });
  return { status: res.status, body: await res.json() };
};

const setStatus = async (orderId, status) => {
  const res = await fetch(`${server.baseUrl}/api/orders/${orderId}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken()}` },
    body: JSON.stringify({ status }),
  });
  return { status: res.status, body: await res.json() };
};

const tentWithVariants = () =>
  createProduct({
    name: 'Tenda Village 13',
    price: 230000,
    stock: 0,
    weight: 1000,
    discountPercent: 50,
    variants: {
      create: [
        { name: 'Tenda', price: null, weight: null, stock: 5, sortOrder: 0 },
        { name: 'Tenda + Alas', price: 485000, weight: 2500, stock: 3, sortOrder: 1 },
      ],
    },
  });

test('order varian memakai harga setelah diskon, menyimpan varian, dan ongkir dihitung dari berat', async () => {
  const product = await tentWithVariants();
  const [plain, withMat] = product.variants.sort((a, b) => a.sortOrder - b.sortOrder);

  const first = await checkout([{ productId: product.id, variantId: plain.id, quantity: 2 }]);
  assert.equal(first.status, 201);
  assert.equal(first.body.order.items[0].price, 115000);
  assert.equal(first.body.order.items[0].variantId, plain.id);
  assert.equal(first.body.order.items[0].variant, 'Tenda');
  assert.equal(first.body.order.totalPrice, 230000 + 10000);
  assert.equal(shippingBodies[0].weight, '2');

  const second = await checkout([{ productId: product.id, variantId: withMat.id, quantity: 2 }]);
  assert.equal(second.status, 201);
  assert.equal(second.body.order.items[0].price, 242500);
  assert.equal(shippingBodies[1].weight, '5');
});

test('varian wajib dan harus milik produk, stok dicek per varian secara total', async () => {
  const product = await tentWithVariants();
  const other = await tentWithVariants();
  const [plain, withMat] = product.variants.sort((a, b) => a.sortOrder - b.sortOrder);

  const missing = await checkout([{ productId: product.id, quantity: 1 }]);
  assert.equal(missing.status, 400);
  assert.match(missing.body.error, /Pilih varian/);

  const foreign = await checkout([{ productId: product.id, variantId: other.variants[0].id, quantity: 1 }]);
  assert.equal(foreign.status, 400);
  assert.match(foreign.body.error, /Varian tidak ditemukan/);

  const tooMany = await checkout([{ productId: product.id, variantId: withMat.id, quantity: 4 }]);
  assert.equal(tooMany.status, 400);
  assert.match(tooMany.body.error, /Stok produk .* tidak mencukupi/);

  const split = await checkout([
    { productId: product.id, variantId: withMat.id, quantity: 1 },
    { productId: product.id, variantId: withMat.id, quantity: 3 },
  ]);
  assert.equal(split.status, 400);
  assert.match(split.body.error, /Stok produk .* tidak mencukupi/);
  assert.equal(await prisma.order.count(), 0);
  assert.ok(plain.id);
});

test('produk tanpa varian tetap memakai alur lama (dengan harga setelah diskon)', async () => {
  const product = await createProduct({ name: 'Matras', price: 100000, stock: 4, weight: 1000, discountPercent: 20 });

  const created = await checkout([{ productId: product.id, quantity: 1 }]);
  assert.equal(created.status, 201);
  assert.equal(created.body.order.items[0].price, 80000);
  assert.equal(created.body.order.items[0].variantId, null);

  assert.equal((await setStatus(created.body.order.id, 'PAID')).status, 200);
  assert.equal((await prisma.product.findUnique({ where: { id: product.id } })).stock, 3);
});

test('PAID mengurangi stok varian sekali saja, CANCELLED mengembalikannya', async () => {
  const product = await tentWithVariants();
  const variant = product.variants.find((v) => v.name === 'Tenda');
  const created = await checkout([{ productId: product.id, variantId: variant.id, quantity: 2 }]);
  const orderId = created.body.order.id;
  const variantStock = async () => (await prisma.productVariant.findUnique({ where: { id: variant.id } })).stock;

  assert.equal((await setStatus(orderId, 'PAID')).status, 200);
  assert.equal(await variantStock(), 3);
  assert.equal((await prisma.product.findUnique({ where: { id: product.id } })).stock, 0);

  assert.equal((await setStatus(orderId, 'PAID')).status, 200);
  assert.equal(await variantStock(), 3);

  assert.equal((await setStatus(orderId, 'CANCELLED')).status, 200);
  assert.equal(await variantStock(), 5);
});

test('PAID ditolak bila stok varian tidak cukup dan stok tidak berubah', async () => {
  const product = await tentWithVariants();
  const variant = product.variants.find((v) => v.name === 'Tenda');
  const created = await checkout([{ productId: product.id, variantId: variant.id, quantity: 2 }]);
  await prisma.productVariant.update({ where: { id: variant.id }, data: { stock: 1 } });

  const res = await setStatus(created.body.order.id, 'PAID');
  assert.equal(res.status, 400);
  assert.equal((await prisma.productVariant.findUnique({ where: { id: variant.id } })).stock, 1);
  assert.equal((await prisma.order.findUnique({ where: { id: created.body.order.id } })).stockDeducted, false);
});

test('mengubah diskon setelah order tidak mengubah harga di order lama', async () => {
  const product = await tentWithVariants();
  const variant = product.variants.find((v) => v.name === 'Tenda');
  const created = await checkout([{ productId: product.id, variantId: variant.id, quantity: 1 }]);

  await prisma.product.update({ where: { id: product.id }, data: { discountPercent: 10 } });

  const item = await prisma.orderItem.findFirst({ where: { orderId: created.body.order.id } });
  assert.equal(item.price, 115000);
});
