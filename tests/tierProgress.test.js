import test from 'node:test';
import assert from 'node:assert/strict';
import { tierProgress, sellerStatus, TIER_ORDER, TIER_THRESHOLDS } from '../src/lib/tiers.js';

test('tierProgress for gold seller is top tier', () => {
  const result = tierProgress({ tier: 'gold', confirmedDeliveries: 214 });
  assert.equal(result.next, null);
  assert.equal(result.pct, 100);
});

test('tierProgress for bronze seller points to silver', () => {
  const result = tierProgress({ tier: 'bronze', confirmedDeliveries: 24 });
  assert.equal(result.next, 'silver');
  assert.ok(result.needed >= 24);
});

test('sellerStatus labels', () => {
  assert.equal(sellerStatus({ status: 'active' }).label, 'Verified seller');
  assert.equal(sellerStatus({ status: 'suspended' }).tone, 'danger');
});

test('tier constants', () => {
  assert.deepEqual(TIER_ORDER[0], 'unverified');
  assert.equal(TIER_THRESHOLDS.gold.deliveries, 100);
});