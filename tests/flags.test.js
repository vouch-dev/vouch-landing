import test from 'node:test';
import assert from 'node:assert/strict';
import { flags, isFlagOn, FLAG_LABELS } from '../src/lib/flags.js';

test('all feature flags are on', () => {
  for (const key of Object.keys(flags)) {
    assert.equal(isFlagOn(key), true);
  }
});

test('FLAG_LABELS has a label for each flag', () => {
  for (const key of Object.keys(flags)) {
    assert.equal(typeof FLAG_LABELS[key], 'string');
  }
});