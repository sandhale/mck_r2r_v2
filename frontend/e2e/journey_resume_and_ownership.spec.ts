import { expect, test, type Page } from './_pipeline_guard';
import { login } from './support/login';

const AMARA_STARTED = '00000000-0000-4000-8000-0000000000a1';

async function loginAs(page: Page, email: string | undefined, password: string | undefined) {
  if (!email || !password) throw new Error('seed credentials are not set (loaded from backend/dev.env)');
  await page.goto('/login');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('navigation', { name: 'Open an account' })).toBeVisible();
}

test('Amara resumes a seeded STARTED application and lands on details', async ({ page }) => {
  await login(page);
  await page.getByLabel('Application reference').fill(AMARA_STARTED);
  await page.getByRole('button', { name: 'Resume application' }).click();
  await expect(page.getByText('Welcome back')).toBeVisible();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/apply/details/${AMARA_STARTED}$`));
  await expect(page.getByRole('heading', { level: 1, name: 'Your details' })).toBeVisible();
});

test('Ben cannot open Amara\'s application by its reference', async ({ page }) => {
  await loginAs(page, process.env.APP_SEED_EMAIL_2, process.env.APP_SEED_PASSWORD_2);
  await page.getByLabel('Application reference').fill(AMARA_STARTED);
  await page.getByRole('button', { name: 'Resume application' }).click();
  await expect(page.getByText('We could not find that application')).toBeVisible();
  await expect(page.getByText('Welcome back')).toHaveCount(0);

  // Going straight to the page gives the same notification and no details form.
  await page.goto(`/apply/details/${AMARA_STARTED}`);
  await expect(page.getByText('We could not find that application')).toBeVisible();
  await expect(page.getByLabel('Given name (required)')).toHaveCount(0);
});

test('an unauthenticated visit redirects to /login', async ({ page }) => {
  await page.goto(`/apply/details/${AMARA_STARTED}`);
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/apply');
  await expect(page).toHaveURL(/\/login$/);
});

test('after signing out, going back needs a sign-in again', async ({ page }) => {
  await login(page);
  await page.getByLabel('Application reference').fill(AMARA_STARTED);
  await page.getByRole('button', { name: 'Resume application' }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/apply/details/${AMARA_STARTED}$`));

  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByLabel('Given name (required)')).toHaveCount(0);
  expect(await page.evaluate(() => sessionStorage.getItem('r2r.session.token'))).toBeNull();
});
