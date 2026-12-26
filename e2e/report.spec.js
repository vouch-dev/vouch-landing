import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { loadTestData, signInClient } from './helpers/db.js';

test('report requires matching payment id; evidence private; seller reply and decision', async () => {
  const data = loadTestData();
  const buyerClient = await signInClient(data.users.buyer1.email, data.password);
  const sellerClient = await signInClient(data.users.seller1.email, data.password);

  // Non-matching transaction id should fail at app level; at DB level insert allowed but match_payment_identifier false.
  const { data: match } = await buyerClient.rpc('match_payment_identifier', {
    p_seller_id: data.sellers.seller1,
    p_value: 'NOPE',
  });
  expect(match).toBeFalsy();

  // Create report with matching transaction id (via direct insert like app).
  const replyDue = new Date(Date.now() + 72 * 3600 * 1000).toISOString();
  const { data: report, error: rErr } = await buyerClient
    .from('reports')
    .insert({
      seller_id: data.sellers.seller1,
      reporter_id: data.users.buyer1.id,
      transaction_ref: 'TX-E2E-1',
      amount: 500,
      description: 'E2E test report',
      status: 'awaiting_reply',
      reply_due_at: replyDue,
    })
    .select('*')
    .single();
  expect(rErr).toBeNull();
  const reportId = report.id;

  // Upload evidence as buyer.
  const blob = new Blob(['hello'], { type: 'application/pdf' });
  const file = new File([blob], 'evidence.pdf', { type: 'application/pdf' });
  const path = `${reportId}/test.pdf`;
  const { error: upErr } = await buyerClient.storage.from('evidence').upload(path, file, { contentType: 'application/pdf' });
  expect(upErr).toBeNull();
  const { error: evErr } = await buyerClient.from('report_evidence').insert({
    report_id: reportId,
    storage_path: path,
    file_name: 'evidence.pdf',
    mime_type: 'application/pdf',
    size_bytes: 5,
  });
  expect(evErr).toBeNull();

  // Evidence is private: seller (non-admin) must NOT see reporter evidence.
  const { data: evList } = await sellerClient.from('report_evidence').select('*').eq('report_id', reportId);
  expect((evList || []).length).toBe(0);

  // Seller reply.
  const { error: replyErr } = await sellerClient.from('report_replies').insert({
    report_id: reportId,
    author_id: data.users.seller1.id,
    body: 'Seller reply E2E',
  });
  expect(replyErr).toBeNull();

  // Admin decision.
  const adminClient = await (async () => {
    const c = createClient(process.env.TEST_SUPABASE_URL, process.env.TEST_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
    const { error } = await c.auth.signInWithPassword({ email: data.users.admin.email, password: data.password });
    if (error) throw error;
    return c;
  })();
  const { error: decErr } = await adminClient.from('reports').update({ status: 'resolved', decided_by: data.users.admin.id, decided_at: new Date().toISOString() }).eq('id', reportId);
  expect(decErr).toBeNull();

  // Appeal by buyer (different reviewer required; buyer isn't reviewer so ok).
  const { error: appealErr } = await buyerClient.from('reports').update({ appeal_text: 'I appeal', appealed_at: new Date().toISOString() }).eq('id', reportId).is('appeal_text', null);
  expect(appealErr).toBeNull();
});
