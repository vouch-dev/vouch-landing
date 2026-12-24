import test from 'node:test';
import assert from 'node:assert/strict';
import { getDevRole, setDevRole, getCurrentUser, useSession, canAccess } from '../src/lib/auth.js';

test('getDevRole defaults to visitor without storage', () => {
  assert.equal(getDevRole(), 'visitor');
});

test('setDevRole does not throw without storage', () => {
  setDevRole('buyer');
  assert.equal(typeof getDevRole(), 'string');
});

test('useSession returns visitor when no supabase', () => {
  const session = useSession();
  assert.equal(session.signedIn, false);
  assert.equal(session.role, 'visitor');
});

test('canAccess public is true', () => {
  assert.equal(canAccess('public'), true);
});