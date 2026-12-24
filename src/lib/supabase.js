import { createClient } from '@supabase/supabase-js';

let client = null;

export function isSupabaseConfigured() {
  const env = (typeof import.meta !== 'undefined' && import.meta.env) ? import.meta.env : {};
  return Boolean(env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON);
}

export function getSupabase() {
  if (client) return client;
  if (!isSupabaseConfigured()) return null;
  client = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  return client;
}