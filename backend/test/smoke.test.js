const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startApp, resetDb, prisma } = require('./helpers');

let server;

before(async () => {
  await resetDb();
  server = await startApp();
});

after(async () => {
  await server.close();
  await prisma.$disconnect();
});

test('GET /api/products mengembalikan array kosong pada database bersih', async () => {
  const res = await fetch(`${server.baseUrl}/api/products`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), []);
});
