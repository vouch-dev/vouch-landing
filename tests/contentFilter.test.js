import test from 'node:test';
import assert from 'node:assert/strict';
import { findBlockedContent, isAllowedPost } from '../src/lib/contentFilter.js';

test('contentFilter allows clean text', () => {
  assert.equal(isAllowedPost('Great seller, fast delivery'), true);
  assert.deepEqual(findBlockedContent('Great seller, fast delivery'), []);
});

test('contentFilter blocks phone numbers', () => {
  assert.equal(isAllowedPost('Call me at 9876543210'), false);
  assert.ok(findBlockedContent('Call me at 9876543210').includes('phone'));
});

test('contentFilter blocks UPI IDs', () => {
  assert.equal(isAllowedPost('Pay to rahul@upi'), false);
  assert.ok(findBlockedContent('Pay to rahul@upi').includes('upi'));
});

test('contentFilter blocks address-like text', () => {
  assert.equal(isAllowedPost('Send it to 12 Main Street'), false);
  assert.ok(findBlockedContent('Send it to 12 Main Street').includes('address'));
});
