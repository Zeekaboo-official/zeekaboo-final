// The per-visitor limits that protect log-in and forms still work (run last: it uses up one visitor's allowance).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '../support/client.mjs';

test('admin log-in is limited to 10 tries per 15 minutes per visitor', async () => {
  const c = new Client({ admin: true });
  const codes = [];
  for (let i = 0; i < 11; i++) codes.push((await c.post('/api/admin/login', { email: 'nobody@example.com', password: 'wrong-password-' + i })).status);
  assert.deepEqual(codes.slice(0, 10), Array(10).fill(401));
  assert.equal(codes[10], 429);
  // another visitor is not affected
  assert.equal((await new Client({ admin: true }).post('/api/admin/login', { email: 'nobody@example.com', password: 'x-wrong-password' })).status, 401);
});

test('contact form is limited to 5 messages per hour per visitor', async () => {
  const c = new Client();
  const codes = [];
  for (let i = 0; i < 6; i++) codes.push((await c.post('/api/contact', { name: 'Limit Test', email: 'limit@example.com', subject: 'Test', message: 'Rate limit test message ' + i })).status);
  assert.deepEqual(codes, [201, 201, 201, 201, 201, 429]);
});
