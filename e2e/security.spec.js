import { test, expect } from '@playwright/test';
import { loadTestData, signInClient, anonClient } from './helpers/db.js';

test('uninvited email cannot create an account or write data', async () => {
  const client = anonClient();
  const email = `uninvited-${Date.now()}@test.vouch`;
  const { data, error } = await client.auth.signUp({
    email,
    password: 'TestPass!234',
  });
  // Either the request errors or no usable session/user is created.
  const created = !!data?.user && !error;
  expect(created).toBe(false);

  // A signed-out client cannot write to a public table.
  const { error: writeErr } = await client
    .from('posts')
    .insert({ author_id: '00000000-0000-0000-0000-000000000000', body: 'should not save', lane: 'discussion' });
  expect(writeErr).toBeTruthy();
});

test('signed-out visitor cannot read private data', async () => {
  const client = anonClient();
  const privateTables = ['profiles', 'payment_identifiers', 'report_evidence', 'confirmations', 'reports', 'app_secrets'];
  for (const table of privateTables) {
    const { data, error } = await client.from(table).select('*').limit(5);
    // Either an error or an empty result is acceptable; never rows.
    if (!error) {
      expect((data || []).length).toBe(0);
    }
  }
});

test('report filing is blocked on the server for signed-out and invalid transactions', async () => {
  const data = loadTestData();
  const client = anonClient();
  const replyDue = new Date(Date.now() + 72 * 3600 * 1000).toISOString();
  const { error } = await client.from('reports').insert({
    seller_id: data.sellers.seller1,
    reporter_id: data.users.buyer1.id,
    transaction_ref: 'TX-E2E-1',
    status: 'awaiting_reply',
    reply_due_at: replyDue,
  });
  expect(error).toBeTruthy();

  // An authenticated user cannot file with a transaction id that does not match.
  const buyerClient = await signInClient(data.users.buyer1.email, data.password);
  const { error: badErr } = await buyerClient.from('reports').insert({
    seller_id: data.sellers.seller1,
    reporter_id: data.users.buyer1.id,
    transaction_ref: 'DOES-NOT-MATCH',
    status: 'awaiting_reply',
    reply_due_at: replyDue,
  });
  expect(badErr).toBeTruthy();
});

test('no one can give themselves a role, verification or tier', async () => {
  const data = loadTestData();
  const buyerClient = await signInClient(data.users.buyer1.email, data.password);
  const sellerClient = await signInClient(data.users.seller1.email, data.password);

  // Role: attempting to become admin must not stick.
  await buyerClient.from('profiles').update({ role: 'admin' }).eq('id', data.users.buyer1.id);
  const { data: profile } = await buyerClient.from('profiles').select('role').eq('id', data.users.buyer1.id).single();
  expect(profile.role).toBe('buyer');

  // Verification: a seller cannot mark themselves verified.
  const { error: vErr } = await sellerClient
    .from('seller_verifications')
    .insert({ seller_id: data.sellers.seller1, status: 'verified' });
  // Either rejected by policy or not stored as verified.
  if (!vErr) {
    const { data: vRow } = await sellerClient
      .from('seller_verifications')
      .select('status')
      .eq('seller_id', data.sellers.seller1)
      .single();
    expect(vRow?.status).not.toBe('verified');
  } else {
    expect(vErr).toBeTruthy();
  }

  // Tier: a seller cannot raise their own tier.
  const { data: before } = await sellerClient.from('sellers').select('tier').eq('id', data.sellers.seller1).single();
  await sellerClient.from('sellers').update({ tier: 'gold' }).eq('id', data.sellers.seller1);
  const { data: after } = await sellerClient.from('sellers').select('tier').eq('id', data.sellers.seller1).single();
  expect(after.tier).toBe(before.tier);
  expect(after.tier).not.toBe('gold');
});
