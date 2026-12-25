import { test, expect } from '@playwright/test';
import { loadTestData, signInClient } from './helpers/db.js';

test('buyer2 cannot read buyer1 evidence or change buyer1 report', async () => {
  const data = loadTestData();
  const buyer1 = await signInClient(data.users.buyer1.email, data.password);
  const buyer2 = await signInClient(data.users.buyer2.email, data.password);

  // buyer1 creates a report.
  const replyDue = new Date(Date.now() + 72 * 3600 * 1000).toISOString();
  const { data: report } = await buyer1.from('reports').insert({
    seller_id: data.sellers.seller1,
    reporter_id: data.users.buyer1.id,
    transaction_ref: 'TX-E2E-1',
    status: 'awaiting_reply',
    reply_due_at: replyDue,
  }).select('*').single();

  // buyer2 tries to read it -> should be empty/blocked.
  const { data: readAttempt } = await buyer2.from('reports').select('*').eq('id', report.id);
  expect((readAttempt || []).length).toBe(0);

  // buyer2 tries to update it -> should affect 0 rows.
  const { data: upd, error: updErr } = await buyer2.from('reports').update({ description: 'hacked' }).eq('id', report.id).select();
  const affected = (upd || []).length;
  expect(affected === 0 || !!updErr).toBe(true);

  // buyer2 tries to read evidence storage path of buyer1's report -> list should be empty.
  const { data: evList } = await buyer2.from('report_evidence').select('*').eq('report_id', report.id);
  expect((evList || []).length).toBe(0);
});

test('seller2 cannot read seller1 confirmations', async () => {
  const data = loadTestData();
  const seller1 = await signInClient(data.users.seller1.email, data.password);
  const seller2 = await signInClient(data.users.seller2.email, data.password);

  const { data: created } = await seller1.rpc('create_confirmation', {
    p_seller_id: data.sellers.seller1,
    p_order_ref: `PRIV-${Date.now()}`,
    p_amount: 10,
    p_expires_in_hours: 168,
    p_invited: true,
  });
  const row = Array.isArray(created) ? created[0] : created;

  const { data: readAttempt } = await seller2.from('confirmations').select('*').eq('id', row.id);
  expect((readAttempt || []).length).toBe(0);
});
