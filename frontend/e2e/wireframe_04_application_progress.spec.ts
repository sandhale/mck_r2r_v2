import { expect, test } from './_pipeline_guard';
import { startAndSubmitDetails } from './support/apply';
import { login } from './support/login';

const OUTCOME_WORDS = /approved|declined|rejected|screening|sanction|risk rating|referral/i;

test('Continue moves to the progress page, which only says "In progress"', async ({ page }) => {
  await login(page);
  const id = await startAndSubmitDetails(page);
  await page.getByRole('button', { name: 'Start identity check' }).click();
  await expect(page.getByText('Your identity is confirmed')).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();

  await expect(page).toHaveURL(new RegExp(`/apply/progress/${id}$`));
  await expect(page.getByRole('heading', { level: 1, name: 'Application progress' })).toBeVisible();
  await expect(page.getByText('In progress', { exact: true })).toBeVisible();
  await expect(page.getByText('We have everything we need for now')).toBeVisible();
  await expect(page.getByText('This is not a decision on your application.')).toBeVisible();
  await expect(page.getByText(id)).toBeVisible();
  await expect(page.getByText('Submitted on')).toBeVisible();

  await page.getByRole('button', { name: 'Refresh status' }).click();
  await expect(page.getByText('In progress', { exact: true })).toBeVisible();
  await expect(page.getByText(id)).toBeVisible();
  expect(await page.locator('main').innerText()).not.toMatch(OUTCOME_WORDS);

  await page.getByRole('button', { name: 'Return to start' }).click();
  await expect(page).toHaveURL(/\/apply$/);
});

test('visiting the seeded application that is past identity shows "Welcome back"', async ({ page }) => {
  await login(page);
  await startAndSubmitDetails(page);
  const seeded = '00000000-0000-4000-8000-0000000000c2';
  await page.goto(`/apply/progress/${seeded}`);
  await expect(page.getByText('Welcome back')).toBeVisible();
  await expect(page.getByText('Your application is still in progress.')).toBeVisible();
  await expect(page.getByText('In progress', { exact: true })).toBeVisible();
  await expect(page.getByText(seeded)).toBeVisible();
  expect(await page.locator('main').innerText()).not.toMatch(OUTCOME_WORDS);
});
