import { test, expect } from '@playwright/test';
import { loadTestData, signInClient } from './helpers/db.js';
import { createClient } from '@supabase/supabase-js';

test('confirmation link works once then fails', async () => {
  const data = loadTestData();
  const sellerClient = await signInClient(data.users.seller1.email, data.password);
  const buyerClient = await signInClient(data.users.buyer1.email, data.password);

  // Seller creates a confirmation via RPC.
  const { data: created, error: cErr } = await sellerClient.rpc('create_confirmation', {
    p_seller_id: data.sellers.seller1,
    p_order_ref: `ORD-E2E-${Date.now()}`,
    p_amount: 1000,
    p_buyer_id: data.users.buyer1.id,
    p_courier: 'TestCourier',
    p_buyer_contact: 'buyer1',
    p_tracking_ref: 'TRK1',
    p_expires_in_hours: 168,
    p_invited: true,
  });
  expect(cErr).toBeNull();
  const row = Array.isArray(created) ? created[0] : created;
  const token = row.token;
  expect(token).toBeTruthy();

  // Buyer submits via token.
  const { data: sub, error: sErr } = await buyerClient.rpc('submit_confirmation', {
    p_token: token,
    p_status: 'received',
    p_submitter_id: data.users.buyer1.id,
  });
  expect(sErr).toBeNull();
  const subRow = Array.isArray(sub) ? sub[0] : sub;
  expect(subRow.ok).toBe(true);

  // Second use must fail.
  const { data: sub2, error: sErr2 } = await buyerClient.rpc('submit_confirmation', {
    p_token: token,
    p_status: 'received',
    p_submitter_id: data.users.buyer1.id,
  });
  // Either error or ok:false.
  const sub2Row = Array.isArray(sub2) ? sub2[0] : sub2;
  const failed = !!sErr2 || !sub2Row?.ok;
  expect(failed).toBe(true);
});
