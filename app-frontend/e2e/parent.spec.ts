import { expect, test } from '@playwright/test';

import { logIn, PARENT } from './helpers';

test.beforeEach(async ({ page }) => {
  await logIn(page, PARENT);
  await expect(page.getByRole('heading', { name: 'To review' })).toBeVisible();
});

test('a parent approves a finished task with a note', async ({ page }) => {
  await page.getByText('Lia: Tidy your room').click();
  await expect(page.getByRole('img', { name: "Lia's photo" })).toBeVisible();
  await page.getByLabel('Note for Lia').fill('Looks amazing. Thank you!');
  await page.getByRole('button', { name: 'Approve +20' }).click();

  await expect(page.getByRole('heading', { name: 'Approved' })).toBeVisible();
  await page.getByRole('button', { name: 'Back to the review list' }).click();
  await expect(page.getByRole('button', { name: 'Approve: Lia: Tidy your room' })).toHaveCount(0);
});

test('a prize the kid cannot pay for cannot be approved', async ({ page }) => {
  await expect(page.getByText(/Mia needs 20 more coins/)).toBeVisible();
});

test('a parent adds coins for a kid', async ({ page }) => {
  await page.getByRole('tab', { name: 'Kids' }).click();
  await page.getByRole('link', { name: /^Theo, \d+ coins (to spend|short)$/ }).click();
  await page.getByRole('button', { name: 'Add coins' }).click();
  await page.getByRole('textbox', { name: 'Coins' }).fill('7');
  await page.getByLabel(/^Why\?/).fill('Helped carry the shopping');
  await page.getByRole('button', { name: 'Add 7' }).click();

  await expect(page.getByText('Helped carry the shopping').first()).toBeVisible();
});

test("a kid's settings show how they log in", async ({ page }) => {
  await page.getByRole('tab', { name: 'Kids' }).click();
  await page.getByRole('link', { name: /^Lia, \d+ coins (to spend|short)$/ }).click();
  await page.getByRole('link', { name: "Lia's settings" }).click();

  await expect(page.getByRole('heading', { name: 'How Lia logs in' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Username: lia' })).toBeVisible();
  await page.getByRole('button', { name: 'Password: Change' }).click();
  const save = page.getByRole('button', { name: 'Set password' });
  await expect(save).toBeDisabled();
  await page.getByLabel('New password').fill('long enough');
  await expect(save).toBeEnabled();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(save).toHaveCount(0);
});

test('a parent creates a task', async ({ page }) => {
  await page.getByRole('tab', { name: 'Tasks' }).click();
  await page.getByRole('link', { name: 'New task' }).or(page.getByRole('button', { name: 'New task' })).click();
  await page.getByLabel('What needs doing?').fill('Walk the dog');
  await page.getByRole('checkbox', { name: 'Theo' }).click();
  await page.getByRole('button', { name: 'Create task for 1 kid' }).click();

  await expect(page.getByText('Walk the dog').filter({ visible: true })).toBeVisible();
});

test('a parent adds a prize', async ({ page }) => {
  await page.getByRole('tab', { name: 'Prizes' }).click();
  await page.getByRole('button', { name: 'New prize' }).click();
  await page.getByLabel('Name').fill('Board game night');
  await page.getByRole('button', { name: 'Add to the store' }).click();

  await expect(page.getByText('Board game night').filter({ visible: true })).toBeVisible();
});

test('settings show the household', async ({ page }) => {
  await page.getByRole('link', { name: /^Settings/ }).first().click();

  await expect(page.getByText('You are the admin', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Name', { exact: true }).first()).toHaveValue('The Capys');
});
