import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs';

export function loadTestData() {
  return JSON.parse(fs.readFileSync('.e2e-data.json', 'utf8'));
}

export function anonClient() {
  return createClient(process.env.TEST_SUPABASE_URL, process.env.TEST_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function signInClient(email, password) {
  const c = anonClient();
  const { data, error } = await c.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return c;
}
