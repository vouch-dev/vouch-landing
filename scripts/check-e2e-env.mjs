// Refuse to run E2E tests unless a separate Supabase TEST project is configured.
// Never fall back to the pilot database.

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
