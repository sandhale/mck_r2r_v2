import { expect, test } from './_pipeline_guard';
import { fetchApplication, graphql } from './support/graphql';
import { login } from './support/login';
import { startAndSubmitDetails } from './support/apply';

test('a failed digital check holds the application and only passport or licence can be chosen', async ({ page }) => {
  await login(page);
  const id = await startAndSubmitDetails(page);
  await page.goto(`/apply/identity/${id}?identity=fail`);
  await page.getByRole('button', { name: 'Start identity check' }).click();

  await expect(page.getByText('We could not confirm your identity digitally')).toBeVisible();
  await expect(page.getByText('Your application stays on hold until we have it.')).toBeVisible();

  // Only two document types are offered.
  const types = page.getByRole('radio');
  await expect(types).toHaveCount(2);
  await expect(page.getByRole('radio', { name: 'Passport' })).toBeAttached();
  await expect(page.getByRole('radio', { name: 'Driving licence' })).toBeAttached();

  // Held in IDENTITY_PENDING, and there is no way to continue to the completed progress view.
  let app = await fetchApplication(page, id);
  expect(app.data?.application?.lifecycleState).toBe('IDENTITY_PENDING');
  await expect(page.getByRole('button', { name: 'Continue', exact: true })).toHaveCount(0);

  await page.getByRole('radio', { name: 'Driving licence' }).check({ force: true });
  await page.getByLabel('Expiry date (required)').fill('22/07/2031');
  await page.getByLabel('Photo of your document').setInputFiles({
    name: 'licence.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from('not-a-real-photo'),
  });
  await page.getByRole('button', { name: 'Submit document' }).click();
  await expect(page.getByText('We have your document')).toBeVisible();

  // A document does not release the hold, and the page offers no way on to progress.
  app = await fetchApplication(page, id);
  expect(app.data?.application?.lifecycleState).toBe('IDENTITY_PENDING');
  await expect(page.getByRole('button', { name: 'Continue', exact: true })).toHaveCount(0);

  // Resuming the held application returns to identity, not progress.
  await page.goto('/apply');
  await page.getByLabel('Application reference').fill(id);
  await page.getByRole('button', { name: 'Resume application' }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/apply/identity/${id}$`));
});

test('the backend rejects a document type other than passport or licence', async ({ page }) => {
  await login(page);
  const id = await startAndSubmitDetails(page);
  await page.goto(`/apply/identity/${id}?identity=fail`);
  await page.getByRole('button', { name: 'Start identity check' }).click();
  await expect(page.getByText('We could not confirm your identity digitally')).toBeVisible();

  const res = await graphql(
    page,
    'mutation($i: SubmitIdentityDocumentInput!){ submitIdentityDocument(input:$i){ document { id } } }',
    { i: { applicationId: id, documentType: 'UTILITY_BILL', expiryDate: '2031-07-22', reference: 'x' } },
  );
  expect(res.errors?.length).toBeGreaterThan(0);
  const app = await fetchApplication(page, id);
  expect(app.data?.application?.lifecycleState).toBe('IDENTITY_PENDING');
});
