import { test, expect } from '@playwright/test';
import path from 'path';

const APP_URL = 'file://' + path.resolve(__dirname, '../index.html');

test.describe('Smoke checks', () => {
  test('page loads and core controls respond', async ({ page }) => {
    await page.goto(APP_URL);

    await expect(page.locator('#main-title')).toBeVisible();

    const initialTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
    await page.click('#themeToggle');
    const toggledTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
    expect(toggledTheme).not.toBe(initialTheme);

    await page.click('#tab-settings');
    await expect(page.locator('#config-title')).toBeVisible();

    await page.click('#tab-generate');
    await expect(page.locator('#teamsContainer')).toBeVisible();
  });
});
