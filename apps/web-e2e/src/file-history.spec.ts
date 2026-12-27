import { expect, test } from '@playwright/test';

test.use({ locale: 'zh-CN' });

test('opening a board clears undo and redo from the previous board', async ({ page }) => {
  await page.addInitScript(() => {
    const data = JSON.stringify({ type: 'drawnix', elements: [], viewport: { zoom: 1 } });
    Object.assign(window, {
      showOpenFilePicker: async () => [{ getFile: async () => new File([data], 'new.drawnix') }],
    });
  });
  await page.goto('/');

  const undo = page.getByRole('button', { name: '撤销' });
  const redo = page.getByRole('button', { name: '重做' });
  const menu = page.getByRole('button', { name: '应用菜单' });
  await expect(menu).toBeVisible();

  await page.mouse.move(330, 350);
  await page.keyboard.press('r');
  await page.mouse.down();
  await page.mouse.move(480, 465, { steps: 5 });
  await page.mouse.up();
  await menu.click();
  await page.getByTestId('reset-button').click();
  await page.getByRole('button', { name: '确认' }).click();
  await undo.click();
  await expect(undo).toBeEnabled();
  await expect(redo).toBeEnabled();

  await menu.click();
  await page.getByTestId('open-button').click();
  await expect(undo).toBeDisabled();
  await expect(redo).toBeDisabled();
});
