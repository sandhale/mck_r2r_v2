import { test, expect } from './_pipeline_guard';
import { USER, loginViaForm, fillDetails } from './helpers';

test('login through the form, then sign out', async ({ page }) => {
  await loginViaForm(page);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await page.goto('/apply');
  await expect(page).toHaveURL(/\/login/);
});

test('wrong password is rejected', async ({ page, apiGuard }) => {
  apiGuard.allow(200, '/graphql');
  await page.goto('/login');
  await page.getByLabel('Email address').fill(USER.email);
  await page.locator('#login-password').fill('wrong-password-1');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Your email or password is not correct.')).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});

test('every route renders when logged in', async ({ page }) => {
  await loginViaForm(page);
  await page.goto('/');
  await expect(page).toHaveURL(/\/apply$/);
  await expect(page.getByRole('heading', { name: 'Choose your account' })).toBeVisible();
  await expect(page.getByRole('radio').first()).toBeAttached();
  await page.goto('/does-not-exist');
  await expect(page).toHaveURL(/\/(apply|login)/);
});

test('full application journey: start, details, identity, progress', async ({ page }) => {
  await loginViaForm(page);
  await page.getByRole('radio').first().check({ force: true });
  await page.getByRole('button', { name: 'Start application' }).click();

  // application reference issued and shown
  await expect(page.getByText(/^[0-9a-f-]{8,}|R2R-/i).first()).toBeVisible();
  const cont = page.getByRole('button', { name: /continue/i }).first();
  await expect(cont).toBeVisible();
  await cont.click();

  await expect(page).toHaveURL(/\/apply\/details\/[^/]+$/);
  const id = page.url().split('/').pop()!;
  await expect(page.getByRole('heading', { name: 'Your details' })).toBeVisible();

  // validation: empty submit shows errors and stays
  await page.getByRole('button', { name: 'Submit details' }).click();
  await expect(page).toHaveURL(/\/apply\/details\//);
  await expect(page.getByText(/required|enter|must/i).first()).toBeVisible();

  await fillDetails(page);
  await page.getByRole('button', { name: 'Submit details' }).click();
  await expect(page.getByText('Your details are saved')).toBeVisible();
  await page.getByRole('button', { name: 'Continue to identity' }).click();

  await expect(page).toHaveURL(new RegExp(`/apply/identity/${id}`));
  await expect(page.getByRole('heading', { name: 'Confirm your identity' })).toBeVisible();
  await page.getByRole('button', { name: 'Start identity check' }).click();

  await expect(page.getByRole('heading', { name: 'Your identity is confirmed' }).or(page.getByText('Your identity is confirmed'))).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();

  await expect(page).toHaveURL(new RegExp(`/apply/progress/${id}`));
  await expect(page.getByRole('heading', { name: 'Application progress' })).toBeVisible();
  await expect(page.getByText('Application reference').first()).toBeVisible();
  await expect(page.getByText(id).first()).toBeVisible();

  // progress is reachable again on reload (data persisted)
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Application progress' })).toBeVisible();
});

test('identity check failure falls back to document upload', async ({ page }) => {
  await loginViaForm(page);
  await page.getByRole('radio').first().check({ force: true });
  await page.getByRole('button', { name: 'Start application' }).click();
  await page.getByRole('button', { name: /continue/i }).first().click();
  await expect(page).toHaveURL(/\/apply\/details\/[^/]+$/);
  const id = page.url().split('/').pop()!;
  await fillDetails(page);
  await page.getByRole('button', { name: 'Submit details' }).click();
  await page.getByRole('button', { name: 'Continue to identity' }).click();
  await expect(page).toHaveURL(new RegExp(`/apply/identity/${id}`));
  await page.goto(`/apply/identity/${id}?identity=fail`);
  await page.getByRole('button', { name: 'Start identity check' }).click();
  await expect(page.getByRole('radio', { name: 'Passport' })).toBeAttached();
  await expect(page.getByLabel('Expiry date (required)')).toBeVisible();
});
