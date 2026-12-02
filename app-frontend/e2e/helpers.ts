import type { Page } from '@playwright/test';

export const PARENT = { login: 'mom@example.com', password: 'capycoin-demo' };
export const KID = { login: 'lia', password: 'capycoin-kid' };

export async function logIn(page: Page, who: { login: string; password: string }) {
  await page.goto('/');
  await page.getByRole('radio', { name: 'Username' }).click();
  await page.getByLabel('Username').fill(who.login);
  await page.getByLabel('Password').fill(who.password);
  await page.getByRole('button', { name: 'Log in' }).click();
}
