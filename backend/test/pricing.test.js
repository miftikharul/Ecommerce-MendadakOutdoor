const { test } = require('node:test');
const assert = require('node:assert/strict');
const { finalPrice, decorateProduct } = require('../utils/pricing.util');

test('finalPrice mengembalikan harga yang diketik admin dari persen berpresisi penuh', () => {
  const percent = 100 * (1 - 9000000 / 21309000);
  assert.equal(finalPrice(21309000, percent), 9000000);
});

test('finalPrice menerapkan persen dan mengabaikan diskon kosong', () => {
  assert.equal(finalPrice(100000, 49), 51000);
  assert.equal(finalPrice(100000, null), 100000);
  assert.equal(finalPrice(100000, undefined), 100000);
  assert.equal(finalPrice(100000, 0), 100000);
});

test('finalPrice tidak pernah menghasilkan 0 untuk harga positif', () => {
  assert.equal(finalPrice(1, 99), 1);
});

test('decorateProduct pada produk tanpa varian', () => {
  const result = decorateProduct({ id: 'p1', price: 100000, stock: 7, weight: 1000, discountPercent: 20, variants: [] });
  assert.equal(result.hasVariants, false);
  assert.equal(result.finalPrice, 80000);
  assert.equal(result.minFinalPrice, 80000);
  assert.equal(result.maxFinalPrice, 80000);
  assert.equal(result.totalStock, 7);
});

test('decorateProduct pada produk dengan varian dan diskon', () => {
  const result = decorateProduct({
    id: 'p2',
    price: 230000,
    stock: 0,
    weight: 1000,
    discountPercent: 50,
    variants: [
      { id: 'v2', name: 'Tenda + Alas', price: 485000, weight: 2500, stock: 2, sortOrder: 1 },
      { id: 'v1', name: 'Tenda', price: null, weight: null, stock: 3, sortOrder: 0 },
    ],
  });
  assert.equal(result.hasVariants, true);
  assert.equal(result.minFinalPrice, 115000);
  assert.equal(result.maxFinalPrice, 242500);
  assert.equal(result.totalStock, 5);
  assert.deepEqual(result.variants.map((v) => v.id), ['v1', 'v2']);
  assert.equal(result.variants[0].unitPrice, 230000);
  assert.equal(result.variants[0].finalPrice, 115000);
  assert.equal(result.variants[0].unitWeight, 1000);
  assert.equal(result.variants[1].unitWeight, 2500);
});
