import { expect, test } from '@playwright/test';

import { logIn, PARENT } from './helpers';

test('a parent uses the sidebar and the coin history table', async ({ page }) => {
  await logIn(page, PARENT);

  await expect(page.getByRole('heading', { name: /^Good (morning|afternoon|evening), Mom$/ })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Review' })).toHaveCount(0);

  await page.getByRole('link', { name: 'Coin history' }).click();
  await expect(page).toHaveURL(/\/parent\/history/);
  // The dashboard's preview stays mounted behind this page, so each entry is
  // there twice until the filter changes this page's list.
  await expect(page.getByText('Birthday coins from Grandma')).toHaveCount(2);

  await page.getByRole('radio', { name: 'Lia' }).last().click();
  await expect(page.getByText('Birthday coins from Grandma')).toHaveCount(1);
  await expect(page.getByText('Helping Grandma in the garden').last()).toBeVisible();
});
