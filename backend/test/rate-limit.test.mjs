// Rate limiter behaviour as a browser sees it. Run: npm test   (no database needed)
process.env.JWT_SECRET ||= 'test-only-secret-test-only-secret-test-only';
process.env.CSRF_SECRET ||= 'test-only-csrf-test-only-csrf-test-only-csrf';
process.env.ORIGIN = 'http://localhost:3000';
process.env.RATE_LIMIT_MAX = '3';

import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';

const { app } = await import('../src/app.js');
const { authCookieName, signAccessToken } = await import('../src/utils/jwt.js');

const server = createServer(app);
await new Promise((resolve) => server.listen(0, resolve));
test.after(() => server.close());

const url = `http://localhost:${server.address().port}/api/v1/csrf-token`;
const call = (token, method = 'GET') => fetch(url, {
  method,
  headers: { Origin: 'http://localhost:3000', ...(token ? { Cookie: `${authCookieName}=${token}` } : {}) }
});
const useUp = async (token) => {
  for (let i = 0; i < 3; i += 1) assert.equal((await call(token)).status, 200);
};

test('a limited request is readable by the browser and says why', async () => {
  await useUp();
  const res = await call();
  assert.equal(res.status, 429);
  assert.equal(res.headers.get('access-control-allow-origin'), 'http://localhost:3000');
  assert.match((await res.json()).message, /too many requests/i);
});

test('signed-in users on one IP address do not use up each other\'s allowance', async () => {
  const alice = signAccessToken({ sub: 'alice' });
  await useUp(alice);
  assert.equal((await call(alice)).status, 429);
  assert.equal((await call(signAccessToken({ sub: 'bob' }))).status, 200);
});

test('a made-up session cookie does not give a fresh allowance', async () => {
  assert.equal((await call('not-a-real-token')).status, 429);
});

test('CORS preflight requests are not counted', async () => {
  const carol = signAccessToken({ sub: 'carol' });
  for (let i = 0; i < 5; i += 1) await call(carol, 'OPTIONS');
  await useUp(carol);
});

test('requests from a disallowed origin are limited too', async () => {
  // They are counted by IP address, which the first test has already used up.
  const res = await fetch(url, { headers: { Origin: 'http://evil.example' } });
  assert.equal(res.status, 429);
  assert.equal(res.headers.get('access-control-allow-origin'), null);
});
