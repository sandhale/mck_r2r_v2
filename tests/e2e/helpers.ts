import { expect, type Page } from './_pipeline_guard';

export const USER = { email: 'amara.okafor@r2r.test', password: 'Passw0rd!Demo12' };

export async function loginViaForm(page: Page, user = USER) {
  await page.goto('/login');
  await page.getByLabel('Email address').fill(user.email);
  await page.locator('#login-password').fill(user.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).not.toHaveURL(/\/login/);
  await expect(page.getByRole('heading', { name: 'Choose your account' })).toBeVisible();
}

export async function fillDetails(page: Page) {
  await page.getByLabel('Given name (required)').fill('Amara');
  await page.getByLabel('Family name (required)').fill('Okafor');
  await page.getByLabel('Date of birth (required)').fill('14/03/1996');
  await page.getByLabel('Address line 1 (required)').first().fill('1 High Street');
  await page.getByLabel('Town or city (required)').first().fill('London');
  await page.getByLabel('Postcode (required)').first().fill('SW1A 1AA');
  await page.getByLabel('Living here since (required)').first().fill('01/01/2015');
  await page.locator('label[for="tax-yes"]').click();
  await page.locator('label[for="own-yes"]').click();
  await page.locator('label[for="decl-true"]').click();
}
