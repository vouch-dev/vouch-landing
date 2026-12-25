import { test, expect } from '@playwright/test';
import { loadTestData, signInClient } from './helpers/db.js';

test('seller can save profile and verification status persists', async () => {
  const data = loadTestData();
  const sellerClient = await signInClient(data.users.seller1.email, data.password);

  const { error: pErr } = await sellerClient
    .from('sellers')
    .update({ bio: 'E2E bio', city: 'Delhi', category: 'Fashion' })
    .eq('id', data.sellers.seller1);
  expect(pErr).toBeNull();

  const { data: row } = await sellerClient.from('sellers').select('bio,city').eq('id', data.sellers.seller1).single();
  expect(row.bio).toBe('E2E bio');

  // Verification schedule + status update as admin.
  const adminClient = await (async () => {
    const c = (await import('./helpers/db.js')).anonClient();
    const { error } = await c.auth.signInWithPassword({ email: data.users.admin.email, password: data.password });
    if (error) throw error;
    return c;
  })();
  const now = new Date().toISOString();
  const { error: vErr } = await adminClient.from('seller_verifications').upsert({
    seller_id: data.sellers.seller1,
    status: 'verified',
    verified_at: now,
    verified_by: data.users.admin.id,
  }, { onConflict: 'seller_id' });
  expect(vErr).toBeNull();

  const { data: vRow } = await sellerClient.from('seller_verifications').select('status').eq('seller_id', data.sellers.seller1).single();
  expect(vRow.status).toBe('verified');
});
