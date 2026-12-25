import { test, expect } from '@playwright/test';
import { signInAs, loadTestData } from './helpers/auth.js';

test('buyer can sign in and sees account link', async ({ page }) => {
  const data = loadTestData();
  await signInAs(page, data.users.buyer1.email);
  await page.goto('/account');
  // Should not redirect to sign-in.
  await expect(page).not.toHaveURL(/\/signin/);
  await expect(page.locator('body')).toContainText(/overview|confirmations|reports/i);
});
