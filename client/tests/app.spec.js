import { test, expect } from '@playwright/test';

test('homepage navigation, dropdown, carousel, search and cart', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Marketly/);
  await expect(page.locator('.promotion-card')).toHaveCount(4);

  const firstTitle = await page.locator('.promotion-card h1').first().textContent();
  await page.getByRole('button', { name: 'Next promotion' }).click();
  await expect(page.locator('.promotion-card h1').first()).not.toHaveText(firstTitle);

  await page.getByRole('button', { name: '☰ Departments' }).click();
  await expect(page.locator('.departments-menu')).toBeVisible();
  await page.locator('.departments-menu').getByRole('button', { name: 'Electronics' }).click();
  await expect(page.locator('.catalog-head h2')).toContainText('Electronics');

  await page.getByRole('button', { name: 'Services ⌄' }).click();
  await expect(page.locator('.services-menu')).toBeVisible();
  await page.locator('.services-menu').getByRole('button', { name: 'Pharmacy' }).click();
  await expect(page.locator('.modal')).toContainText('Pharmacy');
  await page.locator('.modal-close').click();

  await page.getByRole('textbox', { name: 'Search' }).fill('phone');
  await page.getByRole('button', { name: 'Submit search' }).click();
  await expect(page.locator('.product-card').first()).toBeVisible();

  await page.getByRole('button', { name: 'Account' }).click();
  await expect(page.locator('.modal')).toContainText('Sign in');
  await page.locator('.modal-close').click();

  await expect(page.locator('.category-strip')).toBeVisible();
  await expect(page.locator('.feedback-band')).toBeVisible();
  await expect(page.locator('.site-footer')).toBeVisible();
  await page.getByRole('button', { name: 'Close feedback' }).click();
  await expect(page.locator('.feedback-band')).toHaveCount(0);
});
