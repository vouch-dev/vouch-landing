import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateTier } from '../src/lib/tiers.js';

test('calculateTier returns unverified with no deliveries', () => {
  assert.equal(calculateTier({}), 'unverified');
});

test('calculateTier returns verified for checked identity and no deliveries', () => {
  assert.equal(calculateTier({ identityVerified: true }), 'verified');
});

test('calculateTier returns bronze at bronze thresholds', () => {
  assert.equal(calculateTier({ confirmedDeliveries: 10, distinctBuyers: 8, daysActive: 30 }), 'bronze');
});

test('calculateTier returns silver at silver thresholds', () => {
  assert.equal(calculateTier({ confirmedDeliveries: 30, distinctBuyers: 20, daysActive: 90, disputeRate: 4 }), 'silver');
});

test('calculateTier returns gold at gold thresholds', () => {
  assert.equal(calculateTier({ confirmedDeliveries: 100, distinctBuyers: 60, daysActive: 180, disputeRate: 2 }), 'gold');
});

test('calculateTier drops a tier when dispute rate is too high', () => {
  assert.equal(calculateTier({ confirmedDeliveries: 100, distinctBuyers: 60, daysActive: 180, disputeRate: 4 }), 'silver');
});

test('calculateTier returns unverified when a hard dispute is open', () => {
  assert.equal(calculateTier({ confirmedDeliveries: 100, distinctBuyers: 60, daysActive: 180, disputeRate: 1, openHardDisputes: 1 }), 'unverified');
});
