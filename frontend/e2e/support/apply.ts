import { expect, type Page } from '@playwright/test';

/** Call login(page) first. Starts a fresh current-account application and submits eligible details through the UI. Returns the application id. */
export async function startAndSubmitDetails(page: Page): Promise<string> {
  await page.getByRole('radio', { name: /Current account/ }).check({ force: true });
  await page.getByRole('button', { name: 'Start application' }).click();
  await page.getByRole('button', { name: 'Continue to your details' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Your details' })).toBeVisible();
  const id = /\/apply\/details\/([^/?]+)/.exec(page.url())?.[1];
  if (!id) throw new Error(`no application id in ${page.url()}`);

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
  await page.getByRole('button', { name: 'Continue to identity' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Confirm your identity' })).toBeVisible();
  return id;
}
