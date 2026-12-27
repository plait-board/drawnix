import { expect, test } from '@playwright/test';
import { resolve } from 'node:path';
import { readFile } from 'node:fs/promises';

test('inserts a grouped library shape, undoes it and shares a local copy', async ({ page }) => {
  await page.goto('/');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const openLibrary = async () => {
    await button('更多工具').click();
    await page.getByText('图形库', { exact: true }).click();
  };
  const library = page.getByRole('region', { name: '图形库' });
  const parts = page.locator('.element-host [plait-geometry]');
  await openLibrary();
  await library.getByRole('combobox').selectOption('technology');
  await library.getByRole('searchbox').fill('机器人');
  await expect(library.getByText('相机')).toHaveCount(0);
  await button('机器人').click();
  await expect(library).toBeHidden();
  await expect(parts.first()).toBeVisible();
  const count = await parts.count();
  expect(count).toBeGreaterThan(1);
  await button('撤销').click();
  await expect(parts).toHaveCount(0);
  await button('重做').click();
  await expect(parts).toHaveCount(count);
  await parts.last().click();
  await openLibrary();
  await library.getByRole('button', { name: /添加所选图形/ }).click();
  await library.getByPlaceholder('图形名称').fill('My robot');
  await button('保存').click();
  await expect(button('My robot')).toBeVisible();
  const download = page.waitForEvent('download');
  await button('导出我的图形').click();
  const buffer = await readFile(await (await download).path());
  await library.getByRole('button', { name: /删除 My robot/ }).click();
  await expect(button('My robot')).toHaveCount(0);
  await library
    .locator('input[type=file]')
    .setInputFiles({ name: 'library.json', mimeType: 'application/json', buffer });
  await expect(button('My robot')).toBeVisible();
  await page.reload();
  await openLibrary();
  await button('My robot').click();
  await expect(parts).toHaveCount(count * 2);
  const ids = await parts.evaluateAll((items) =>
    items.map((item) => item.getAttribute('plait-data-id'))
  );
  expect(new Set(ids).size).toBe(count * 2);
});

test.describe('narrow touch devices', () => {
  test.use({ viewport: { width: 320, height: 620 }, hasTouch: true, userAgent: 'Android Mobile' });
  test('can reach the last library card from the creation toolbar', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: '更多工具' }).tap();
    await page.getByText('图形库', { exact: true }).tap();
    const panel = page.getByRole('region', { name: '图形库' });
    await expect(panel).toBeVisible();
    await panel.getByRole('button', { name: '靶心', exact: true }).tap();
    await expect(panel).toBeHidden();
    const parts = page.locator('.element-host [plait-geometry]');
    await expect(parts.first()).toBeVisible();
    await page.getByRole('button', { name: '撤销', exact: true }).tap();
    await expect(parts).toHaveCount(0);
  });
});

test('imports the shared network pack once and keeps it after a rejected import', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: '更多工具' }).click();
  await page.getByText('图形库', { exact: true }).click();
  const library = page.getByRole('region', { name: '图形库' });
  const input = library.locator('input[type=file]');
  const pack = resolve(
    __dirname,
    '../../../packages/drawnix/src/components/shape-library/examples/network.json'
  );
  const search = library.getByRole('searchbox');
  const cards = library.locator('.shape-library__tile');
  for (let i = 0; i < 2; i++) {
    await search.fill('missing');
    await input.setInputFiles(pack);
    await expect(search).toHaveValue('');
    await expect(cards).toHaveCount(4);
  }
  await input.setInputFiles({
    name: 'other.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"version":99,"shapes":[]}'),
  });
  await expect(library.getByRole('alert')).toBeVisible();
  await expect(cards).toHaveCount(4);
  await search.fill('ＳＷＩＴＣＨ network');
  await expect(cards).toHaveCount(1);
  await library.getByRole('button', { name: 'Network Switch', exact: true }).click();
  const parts = page.locator('.element-host [plait-geometry]');
  await expect(parts.first()).toBeVisible();
  await page.getByRole('button', { name: '撤销', exact: true }).click();
  await expect(parts).toHaveCount(0);
});
