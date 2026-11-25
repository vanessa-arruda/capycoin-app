import path from 'node:path';

import { expect, test } from '@playwright/test';

import { KID, logIn } from './helpers';

test.beforeEach(async ({ page }) => {
  await logIn(page, KID);
  await expect(page.getByRole('heading', { name: 'Hi, Lia' })).toBeVisible();
});

test('a kid sends a finished task with a note', async ({ page }) => {
  await page.getByRole('link', { name: /Feed the cat/ }).click();
  await page.getByLabel('Anything to tell your parents?').fill('Full bowl of food');
  await page.getByRole('button', { name: 'I did it, check it' }).click();

  await expect(page.getByRole('heading', { name: 'Sent!' })).toBeVisible();
  await page.getByRole('button', { name: 'Back to my tasks' }).click();
  await expect(page.getByRole('link', { name: /Feed the cat/ })).toContainText('Waiting for a parent');
});

test('a kid sends a finished task with a photo', async ({ page }) => {
  await page.getByRole('link', { name: /Read for 20 minutes/ }).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Add a photo' }).click();
  await (await chooser).setFiles(path.join(__dirname, 'photo.png'));
  await expect(page.getByRole('img', { name: 'Your photo' })).toBeVisible();
  await page.getByRole('button', { name: 'I did it, check it' }).click();

  await expect(page.getByRole('heading', { name: 'Sent!' })).toBeVisible();
});

test('a kid asks for a prize', async ({ page }) => {
  await page.getByRole('tab', { name: 'Store' }).click();
  await page.getByRole('button', { name: 'Get it' }).first().click();
  await expect(page.getByRole('heading', { name: /^Get / })).toBeVisible();
  await page.getByRole('button', { name: 'Ask a parent' }).click();

  await expect(page.getByRole('heading', { name: /^Get / })).toBeHidden();
  await page.getByRole('tab', { name: 'Home' }).click();
  await expect(page.getByText(/set aside for 2 prizes/)).toBeVisible();
});

test('the wallet shows what happened', async ({ page }) => {
  await page.getByRole('tab', { name: 'Wallet' }).click();

  await expect(page.getByText('All my coins')).toBeVisible();
  await expect(page.getByText('Mom: Helping Grandma in the garden')).toBeVisible();
});
