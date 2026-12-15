import { expect, test } from './_pipeline_guard';
import { login } from './support/login';

test('seed applicant signs in and sees the shell', async ({ page }) => {
  await login(page);
  await expect(page).toHaveURL(/\/apply$/);
  await expect(page.getByRole('banner').getByText('R2R Finance')).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Open an account' });
  await expect(nav.getByRole('link', { name: 'Choose your account' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('heading', { level: 1, name: 'Choose your account' })).toBeVisible();
});
