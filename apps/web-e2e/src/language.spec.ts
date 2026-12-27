import { expect, test } from '@playwright/test';

for (const locale of ['zh-TW', 'zh-Hant', 'zh-HK', 'zh-MO', 'zh-CN', 'zh-Hans-TW']) {
  test(`selects the Chinese script for ${locale}`, async ({ browser }) => {
    const page = await browser.newPage({ locale });
    await page.goto('/');
    const menu = ['zh-CN', 'zh-Hans-TW'].includes(locale) ? '应用菜单' : '主選單';
    await expect(page.getByRole('button', { name: menu })).toBeVisible();
    await page.close();
  });
}

test.describe('Traditional Chinese browser', () => {
  test.use({ locale: 'zh-TW' });

  test('keeps a manually selected language on reload', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: '主選單' }).click();
    await page.getByTestId('language-switcher-button').hover();
    await page.getByRole('button', { name: 'English' }).click();
    await expect(page.getByRole('button', { name: 'App Menu' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button', { name: 'App Menu' })).toBeVisible();
  });
});
