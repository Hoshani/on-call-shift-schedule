import { test, expect } from '@playwright/test';
import path from 'path';

const SAMPLE_START = '2024-05-05';
const APP_URL = 'file://' + path.resolve(__dirname, '../index.html');

async function getMarkdown(page) {
  return page.locator('#markdownOut').evaluate((el: HTMLTextAreaElement) => el.value);
}

async function getBodySansLanguageSelect(page) {
  const [bodyText, optionTexts] = await Promise.all([
    page.evaluate(() => document.body.innerText),
    page.evaluate(() => Array.from(document.querySelectorAll('#langSelect option')).map((opt) => opt.textContent || ''))
  ]);
  return optionTexts.reduce((acc, option) => (option ? acc.split(option).join('') : acc), bodyText);
}

const hasArabic = (text: string) => /[\u0600-\u06FF]/.test(text);
const hasLatin = (text: string) => /[A-Za-z]/.test(text);

test.describe('On-Call Shift Schedule', () => {
  test('generates schedule, toggles markdown output, and re-imports blanks', async ({ page }) => {
    await page.goto(APP_URL);
    await page.selectOption('#langSelect', 'en');

    await page.click('#tab-teams');
    await page.fill('#teamName_0', 'Team Alpha');
    await page.fill('#teamName_1', 'Team Beta');

    await page.fill('#memberInp_0', 'Alice');
    await page.press('#memberInp_0', 'Enter');
    await page.fill('#memberInp_0', 'Amy');
    await page.press('#memberInp_0', 'Enter');

    await page.fill('#memberInp_1', 'Bob');
    await page.press('#memberInp_1', 'Enter');

    await page.click('#tab-settings');
    await page.fill('#periodCount', '2');
    await page.fill('#shiftDays', '7');
    await page.fill('#startDate', SAMPLE_START);

    await page.click('#tab-schedule');
    await page.getByRole('button', { name: 'Generate Schedule' }).click();

    const rows = page.locator('#scheduleContainer tbody tr');
    await expect(rows).toHaveCount(2);

    const firstRowSelect = rows.nth(0).locator('td').nth(1).locator('select');
    await expect(firstRowSelect).toHaveValue('Alice');

    const firstPeriodDates = await rows.nth(0).locator('td').first().textContent();
    expect(firstPeriodDates).toBe('2024/05/05 - 2024/05/11');

    const markdownWithoutNames = await getMarkdown(page);
    expect(markdownWithoutNames).toContain('- Alice');
    expect(markdownWithoutNames).not.toContain('(Team Alpha)');

    await page.check('#includeTeamNames');
    await expect(page.locator('#markdownOut')).toHaveValue(/Team Alpha/);

    // remove Team Alpha from second period to create blank assignment
    await rows.nth(1).locator('td').nth(1).locator('select').selectOption('');

    const exportedMarkdown = await getMarkdown(page);
    expect(exportedMarkdown).toContain('*2024/05/12 - 2024/05/18*');

    await page.fill('#markdownIn', exportedMarkdown);
    await page.getByRole('button', { name: 'Import Markdown' }).click();

    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0).locator('td').nth(1).locator('select')).toHaveValue('Alice');
    await expect(rows.nth(1).locator('td').nth(1).locator('select')).toHaveValue('');
  });

  test('language toggle keeps locale-specific text isolated', async ({ page }) => {
    await page.goto(APP_URL);

    const arabicView = (await getBodySansLanguageSelect(page)).replace(/\s+/g, '');
    expect(hasLatin(arabicView)).toBeFalsy();

    await page.selectOption('#langSelect', 'en');
    const englishView = (await getBodySansLanguageSelect(page)).replace(/\s+/g, '');
    expect(hasArabic(englishView)).toBeFalsy();
  });
});
