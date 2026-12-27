import { expect, test, type Route } from '@playwright/test';

test.use({ locale: 'zh-CN' });

test('previews the latest Markdown only after the parser loads', async ({ page }) => {
  let parser!: Route;
  await page.route(/markdown-to-drawnix\.js/, (route) => {
    parser = route;
  });
  await page.goto('/');
  await page.getByRole('button', { name: '更多工具' }).click();
  await page.getByTestId('markdown-to-drawnix-button').click();

  const dialog = page.getByRole('dialog');
  const insert = dialog.getByRole('button', { name: '插入' });
  await expect.poll(() => !!parser).toBe(true);
  await dialog.getByRole('textbox').fill('# Travel\n\n- Tickets');
  await expect(dialog.getByTestId('ttd-dialog-output-error')).toBeHidden();
  await expect(insert).toBeDisabled();

  await parser.continue();
  await expect(dialog.getByText('Tickets', { exact: true })).toBeVisible();
  await insert.click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText('Tickets')).toBeVisible();
});
