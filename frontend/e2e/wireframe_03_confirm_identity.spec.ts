import { expect, test } from './_pipeline_guard';
import { startAndSubmitDetails } from './support/apply';
import { login } from './support/login';

test('a passed digital check shows "Your identity is confirmed" with the recorded time', async ({ page }) => {
  await login(page);
  const id = await startAndSubmitDetails(page);
  await expect(page.getByRole('heading', { name: 'Digital identity check' })).toBeVisible();
  await expect(page.getByText('Not yet confirmed')).toBeVisible();
  await page.getByRole('button', { name: 'Start identity check' }).click();

  await expect(page.getByText('Your identity is confirmed')).toBeVisible();
  await expect(page.getByText('Thank you. You can continue with your application.')).toBeVisible();
  await expect(page.getByText('Confirmed on')).toBeVisible();
  await expect(page.getByText(/\d{1,2} \w+ \d{4}, \d{2}:\d{2}/)).toBeVisible();
  await expect(page.getByText(id)).toBeVisible();

  // A reload decides the view from the backend, not from memory.
  await page.reload();
  await expect(page.getByText('Your identity is confirmed')).toBeVisible();
});

test('a failed digital check offers the backup document and records it', async ({ page }) => {
  await login(page);
  const id = await startAndSubmitDetails(page);
  await page.goto(`/apply/identity/${id}?identity=fail`);
  await page.getByRole('button', { name: 'Start identity check' }).click();

  await expect(page.getByText('We could not confirm your identity digitally')).toBeVisible();
  await expect(page.getByText('Your application stays on hold until we have it.')).toBeVisible();
  await page.getByRole('radio', { name: 'Passport' }).check({ force: true });
  await page.getByLabel('Expiry date (required)').fill('22/07/2031');
  await page.getByLabel('Photo of your document').setInputFiles({
    name: 'passport.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from('not-a-real-photo'),
  });
  await page.getByRole('button', { name: 'Submit document' }).click();

  await expect(page.getByText('We have your document')).toBeVisible();
  await expect(page.getByText('Passport, expires 22/07/2031')).toBeVisible();

  await page.reload();
  await expect(page.getByText('Passport, expires 22/07/2031')).toBeVisible();
});

test('the seeded failed-check application opens straight on the backup document form', async ({ page }) => {
  await login(page);
  await startAndSubmitDetails(page);
  await page.goto('/apply/identity/00000000-0000-4000-8000-0000000000c1');
  await expect(page.getByText('We could not confirm your identity digitally')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Submit document' })).toBeVisible();
});
