import { expect, test } from './_pipeline_guard';
import { fetchApplication } from './support/graphql';
import { login } from './support/login';

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/;

test('Amara opens a current account: start, details, identity, progress', async ({ page }) => {
  await login(page);

  // WF1: choose and start.
  await page.getByRole('radio', { name: /Current account/ }).check({ force: true });
  await page.getByRole('button', { name: 'Start application' }).click();
  await expect(page.getByText('Application started')).toBeVisible();
  const reference = (await page.getByRole('complementary').locator('.r2r-id-value').innerText()).trim();
  expect(reference).toMatch(UUID);

  // The reference is the id the backend issued, and the application is STARTED.
  let app = await fetchApplication(page, reference);
  expect(app.errors).toBeUndefined();
  expect(app.data?.application).toMatchObject({ id: reference, lifecycleState: 'STARTED', product: { productType: 'CURRENT' } });

  // Resume at STARTED lands on details without reselecting the product.
  await page.goto('/apply');
  await page.getByLabel('Application reference').fill(reference);
  await page.getByRole('button', { name: 'Resume application' }).click();
  await expect(page.getByText('Welcome back')).toBeVisible();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/apply/details/${reference}$`));

  // WF2: details with the wireframe values.
  await expect(page.getByRole('heading', { level: 1, name: 'Your details' })).toBeVisible();
  await page.getByLabel('Given name (required)').fill('Amara');
  await page.getByLabel('Family name (required)').fill('Okafor');
  await page.getByLabel('Date of birth (required)').fill('14/03/1996');
  await page.locator('#addresses-0--line1').fill('12 Marlow Court');
  await page.locator('#addresses-0--city').fill('Leeds');
  await page.locator('#addresses-0--postcode').fill('LS1 4AP');
  await page.locator('#addresses-0--fromDate').fill('01/09/2023');
  await page.locator('#addresses-1--line1').fill('7 Hallam Street');
  await page.locator('#addresses-1--city').fill('Sheffield');
  await page.locator('#addresses-1--postcode').fill('S1 2BX');
  await page.locator('#addresses-1--fromDate').fill('01/10/2019');
  await page.locator('#addresses-1--toDate').fill('31/08/2023');
  await page.getByRole('radio', { name: 'Yes', exact: true }).first().check({ force: true });
  await page.getByRole('radio', { name: 'Yes, it is for me' }).check({ force: true });
  await page.getByRole('checkbox', { name: /I confirm the information I have given is true and complete/ }).check({ force: true });
  await page.getByRole('button', { name: 'Submit details' }).click();
  await expect(page.getByText('Your details are saved')).toBeVisible();

  app = await fetchApplication(page, reference);
  expect(app.data?.application?.lifecycleState).toBe('DETAILS_CAPTURED');

  // Resume at DETAILS_CAPTURED lands on identity.
  await page.goto('/apply');
  await page.getByLabel('Application reference').fill(reference);
  await page.getByRole('button', { name: 'Resume application' }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/apply/identity/${reference}$`));

  // WF3: identity passes.
  await page.getByRole('button', { name: 'Start identity check' }).click();
  await expect(page.getByText('Your identity is confirmed')).toBeVisible();
  await expect(page.getByText(reference)).toBeVisible();

  // WF4: Continue runs screening on the server and shows only "In progress".
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/apply/progress/${reference}$`));
  await expect(page.getByRole('heading', { level: 1, name: 'Application progress' })).toBeVisible();
  await expect(page.getByText('In progress', { exact: true })).toBeVisible();
  await expect(page.getByText(reference)).toBeVisible();
  expect(await page.locator('main').innerText()).not.toMatch(/sanction|risk rating|adverse|PEP|approved|declined/i);

  // Backend truth: screening completed, application is in SCREENING.
  app = await fetchApplication(page, reference);
  expect(app.data?.application).toMatchObject({ id: reference, lifecycleState: 'SCREENING' });

  // Resume at SCREENING lands on progress; a reload keeps the same reference.
  await page.goto('/apply');
  await page.getByLabel('Application reference').fill(reference);
  await page.getByRole('button', { name: 'Resume application' }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/apply/progress/${reference}$`));
  await page.reload();
  await expect(page.getByText(reference)).toBeVisible();
});
