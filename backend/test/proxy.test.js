const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startApp, prisma } = require('./helpers');

let server;

before(async () => {
  server = await startApp();
});

after(async () => {
  await server.close();
  await prisma.$disconnect();
});

const loginFrom = (clientIp) =>
  fetch(`${server.baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': clientIp },
    body: JSON.stringify({ email: 'nobody@example.com', password: 'salah' }),
  });

test('di balik proxy, batas login dihitung per IP klien, bukan per IP proxy', async () => {
  const statuses = [];
  for (let i = 1; i <= 12; i++) {
    statuses.push((await loginFrom(`203.0.113.${i}`)).status);
  }
  assert.equal(statuses.filter((status) => status === 429).length, 0);
});

test('klien yang sama tetap dibatasi setelah 10 percobaan login', async () => {
  const statuses = [];
  for (let i = 0; i < 11; i++) {
    statuses.push((await loginFrom('198.51.100.7')).status);
  }
  assert.notEqual(statuses[9], 429);
  assert.equal(statuses[10], 429);
});
