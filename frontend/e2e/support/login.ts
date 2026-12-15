import { expect, type Page } from '@playwright/test';

/** Signs in through the login form with the seed applicant (credentials come from backend/dev.env). */
export async function login(page: Page): Promise<void> {
  const email = process.env.APP_SEED_EMAIL;
  const password = process.env.APP_SEED_PASSWORD;
  if (!email || !password) throw new Error('APP_SEED_EMAIL / APP_SEED_PASSWORD are not set (loaded from backend/dev.env)');
  await page.goto('/login');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('navigation', { name: 'Open an account' })).toBeVisible();
}
