import { expect, test } from './_pipeline_guard';
import { login } from './support/login';

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/;

test('choose a savings account, start the application, then resume it by reference', async ({ page }) => {
  await login(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Choose your account' })).toBeVisible();

  await page.getByRole('radio', { name: /Easy-access savings account/ }).check({ force: true });
  await page.getByRole('button', { name: 'Start application' }).click();

  await expect(page.getByText('Application started')).toBeVisible();
  const summary = page.getByRole('complementary');
  await expect(summary.getByText('Started', { exact: true })).toBeVisible();
  const reference = (await summary.locator('.r2r-id-value').innerText()).trim();
  expect(reference).toMatch(UUID);
  await expect(page.getByRole('button', { name: 'Continue to your details' })).toBeVisible();

  // Returning applicant: open the same application from its reference.
  await page.goto('/apply');
  await page.getByLabel('Application reference').fill(reference);
  await page.getByRole('button', { name: 'Resume application' }).click();
  await expect(page.getByText('Welcome back')).toBeVisible();
  await expect(
    page.getByText('Your easy-access savings account application is in progress. You do not need to choose your account again.'),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/apply/details/${reference}$`));
});
