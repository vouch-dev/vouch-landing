import { ensureUser, ensureSeller, seedPaymentIdentifier, ensurePaymentSecret, writeTestData, TEST_USERS } from './helpers/admin.js';

export default async function globalSetup() {
  if (!process.env.TEST_SUPABASE_URL || !process.env.TEST_SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('E2E environment missing. Run npm run test:e2e (which checks env).');
  }

  await ensurePaymentSecret();

  const users = {};
  for (const key of Object.keys(TEST_USERS)) {
    users[key] = await ensureUser(key);
  }

  const seller1Id = await ensureSeller(users.seller1.id, 'e2e-seller1');
  const seller2Id = await ensureSeller(users.seller2.id, 'e2e-seller2');

  await seedPaymentIdentifier(seller1Id, 'TX-E2E-1');

  writeTestData({
    users,
    sellers: { seller1: seller1Id, seller2: seller2Id },
    password: (await import('./helpers/admin.js')).TEST_PASSWORD,
  });

  console.log('E2E global setup complete.');
}
