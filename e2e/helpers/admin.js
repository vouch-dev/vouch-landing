import { createClient } from '@supabase/supabase-js';
import { writeFileSync } from 'node:fs';

const URL = process.env.TEST_SUPABASE_URL;
const SERVICE_KEY = process.env.TEST_SUPABASE_SERVICE_ROLE_KEY;

export const admin = createClient(URL, SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export const TEST_PASSWORD = 'TestPass!234';

export const TEST_USERS = {
  buyer1: { email: 'e2e-buyer1@test.vouch', role: 'buyer' },
  buyer2: { email: 'e2e-buyer2@test.vouch', role: 'buyer' },
  seller1: { email: 'e2e-seller1@test.vouch', role: 'seller' },
  seller2: { email: 'e2e-seller2@test.vouch', role: 'seller' },
  admin: { email: 'e2e-admin@test.vouch', role: 'admin' },
};

export async function ensureInvite(email, role) {
  const { error } = await admin.from('invites').upsert({ email, role }, { onConflict: 'email' });
  if (error) throw error;
}

export async function ensureUser(key) {
  const spec = TEST_USERS[key];
  await ensureInvite(spec.email, spec.role);
  // Try to find existing user.
  const { data: list } = await admin.auth.admin.listUsers();
  let user = (list?.users || []).find((u) => u.email === spec.email);
  if (!user) {
    const { data, error } = await admin.auth.admin.createUser({
      email: spec.email,
      password: TEST_PASSWORD,
      email_confirm: true,
      user_metadata: { consented_at: new Date().toISOString() },
    });
    if (error) throw error;
    user = data.user;
  }
  // Ensure profile role (trigger may have set it; force update as service role).
  await admin.from('profiles').update({ role: spec.role }).eq('id', user.id);
  return { id: user.id, email: spec.email, role: spec.role };
}

export async function ensureSeller(ownerId, handle) {
  const { data: existing } = await admin.from('sellers').select('id').eq('owner_id', ownerId).maybeSingle();
  if (existing) return existing.id;
  const { data, error } = await admin.from('sellers').insert({
    owner_id: ownerId,
    handle,
    category: 'Fashion',
    tier: 'unverified',
  }).select('id').single();
  if (error) throw error;
  return data.id;
}

export async function ensurePaymentSecret() {
  const secret = 'e2e-test-secret-' + 'x'.repeat(32);
  const { error } = await admin.from('app_secrets').upsert({ name: 'payment_hash_secret', value: secret }, { onConflict: 'name' });
  if (error) throw error;
}

export async function seedPaymentIdentifier(sellerId, value) {
  // Use the add_payment_identifier RPC as service role? RPC is security definer; call via admin client.
  const { error } = await admin.rpc('add_payment_identifier', {
    p_seller_id: sellerId,
    p_kind: 'upi',
    p_value: value,
  });
  if (error && !/duplicate|unique/i.test(error.message)) throw error;
}

export function writeTestData(data) {
  writeFileSync('.e2e-data.json', JSON.stringify(data, null, 2));
}
