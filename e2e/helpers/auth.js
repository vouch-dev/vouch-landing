import { chromium } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs';

const admin = createClient(process.env.TEST_SUPABASE_URL, process.env.TEST_SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export function loadTestData() {
  return JSON.parse(fs.readFileSync('.e2e-data.json', 'utf8'));
}

export async function signInAs(page, email) {
  const { data, error } = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email,
    options: { redirectTo: 'http://127.0.0.1:4173' },
  });
  if (error) throw error;
  const link = data.properties.action_link;
  await page.goto(link);
  // Supabase redirects; wait for app to load signed-in state.
  await page.waitForURL(/127\.0\.0\.1:4173/, { timeout: 15_000 });
  await page.waitForTimeout(1000);
}
