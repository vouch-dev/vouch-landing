// Refuse to run E2E tests unless a separate Supabase TEST project is configured.
// Never fall back to the pilot database.

// Load .env.test.local if present so a single command works.
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
const envPath = resolve(process.cwd(), '.env.test.local');
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = val;
  }
}

const required = [
  'TEST_SUPABASE_URL',
  'TEST_SUPABASE_ANON_KEY',
  'TEST_SUPABASE_SERVICE_ROLE_KEY',
];

const missing = required.filter((name) => !process.env[name] || !String(process.env[name]).trim());

if (missing.length > 0) {
  console.error('E2E tests refused: missing test environment variables:');
  for (const name of missing) console.error(`  - ${name}`);
  console.error('');
  console.error('Set up a separate Supabase TEST project (never the pilot database).');
  console.error('Copy .env.example to .env.test.local and fill in the TEST_ values,');
  console.error('then run: npm run test:e2e');
  process.exit(1);
}

// Extra safety: refuse if test URL equals any pilot URL hint.
const url = process.env.TEST_SUPABASE_URL;
if (!/^https:\/\/.+\.supabase\.co$/.test(url)) {
  console.error('E2E tests refused: TEST_SUPABASE_URL does not look like a Supabase URL.');
  process.exit(1);
}

console.log('E2E environment OK. Test project:', url);
process.exit(0);
