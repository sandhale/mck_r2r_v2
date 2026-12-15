import { expect, test, type Page } from './_pipeline_guard';
import { login } from './support/login';

async function startCurrentAccount(page: Page): Promise<void> {
  await login(page);
  await page.getByRole('radio', { name: /Current account/ }).check({ force: true });
  await page.getByRole('button', { name: 'Start application' }).click();
  await page.getByRole('button', { name: 'Continue to your details' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Your details' })).toBeVisible();
}

async function fillDetails(page: Page, familyName: string): Promise<void> {
  await page.getByLabel('Given name (required)').fill('Amara');
  if (familyName) await page.getByLabel('Family name (required)').fill(familyName);
  await page.getByLabel('Date of birth (required)').fill('14/03/1996');
  await page.locator('#addresses-0--line1').fill('12 Marlow Court');
  await page.locator('#addresses-0--line2').fill('Station Road');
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
}

test('submit complete details and get an eligible result', async ({ page }) => {
  await startCurrentAccount(page);
  await fillDetails(page, 'Okafor');
  await page.getByRole('button', { name: 'Submit details' }).click();

  await expect(page.getByText('Your details are saved')).toBeVisible();
  const result = page.getByRole('region', { name: 'Eligibility result' });
  await expect(result.getByText('Eligible for this account')).toBeVisible();
  await expect(result.getByText('Details captured')).toBeVisible();
  await expect(result.getByText(/\d{1,2} \w+ \d{4}, \d{2}:\d{2}/)).toBeVisible();
  await page.getByRole('button', { name: 'Continue to identity' }).click();
  await expect(page).toHaveURL(/\/apply\/identity\//);
});

test('submitting without a family name shows the field error', async ({ page }) => {
  await startCurrentAccount(page);
  await fillDetails(page, '');
  await page.getByRole('button', { name: 'Submit details' }).click();
  await expect(page.getByText('Enter your family name.')).toBeVisible();
  await expect(page.getByText('There is a problem with your details')).toBeVisible();
});
