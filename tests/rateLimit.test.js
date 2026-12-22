import test from 'node:test';
import assert from 'node:assert/strict';
import { createRateLimiter } from '../src/lib/rateLimit.js';

test('rateLimiter allows requests under the limit', () => {
  const limiter = createRateLimiter({ limit: 2, windowMs: 1000 });
  assert.equal(limiter.allow('user', 1), true);
  assert.equal(limiter.allow('user', 2), true);
});

test('rateLimiter blocks requests over the limit', () => {
  const limiter = createRateLimiter({ limit: 2, windowMs: 1000 });
  limiter.allow('user', 1);
  limiter.allow('user', 2);
  assert.equal(limiter.allow('user', 3), false);
});

test('rateLimiter resets after the window', () => {
  const limiter = createRateLimiter({ limit: 1, windowMs: 1000 });
  assert.equal(limiter.allow('user', 1), true);
  assert.equal(limiter.allow('user', 1002), true);
});
