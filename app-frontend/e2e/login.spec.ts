import { expect, test } from '@playwright/test';

import { KID, logIn, PARENT } from './helpers';

test('a parent logs in and sees the parent app', async ({ page }) => {
  await logIn(page, PARENT);

  await expect(page).toHaveURL(/\/parent/);
  await expect(page.getByRole('tab', { name: 'Review' })).toBeVisible();
});

test('a kid logs in and sees the kid app', async ({ page }) => {
  await logIn(page, KID);

  await expect(page).toHaveURL(/\/kid/);
  await expect(page.getByRole('tab', { name: 'Store' })).toBeVisible();
});

test('a wrong password shows the error', async ({ page }) => {
  await logIn(page, { login: 'nobody-here', password: 'wrong-password' });

  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});

test('an invitation link without a token no longer works', async ({ page }) => {
  await page.goto('/invitations/accept');

  await expect(page.getByText('This invitation no longer works')).toBeVisible();
});
