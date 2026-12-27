import { expect, test } from '@playwright/test';

test('changes the stroke and rescales each arrowhead independently', async ({ page }) => {
  await page.goto('/');
  const option = (name: string) => page.getByRole('button', { name, exact: true });
  await option('箭头 — A').click();
  await page.mouse.move(300, 380);
  await page.mouse.down();
  await page.mouse.move(680, 380, { steps: 10 });
  await page.mouse.up();
  const line = page.locator('.element-host [plait-arrow-line]');
  const shaft = line.locator('path[fill="none"]');
  const heads = line.locator('path:not([fill="none"])');
  const height = () => heads.last().evaluate((node) => node.getBoundingClientRect().height);
  await expect(shaft).toHaveAttribute('stroke-width', '2');
  await page.mouse.click(420, 380);
  await option('边框').press('Enter');
  await expect(option('线宽 — 1 px')).toBeFocused();
  await option('线宽 — 4 px').press('Enter');
  await expect(shaft).toHaveAttribute('stroke-width', '4');
  const original = await height();
  expect(original).toBeGreaterThan(0);
  await option('终点 — 箭头').press('Space');
  // Wait for the popover's initial focus before pressing Space on a later option.
  await expect(option('无')).toBeFocused();
  await option('箭头大小 — 150%').press('Space');
  await expect.poll(height).toBeCloseTo(original * 1.5, 0);
  await option('起点 — 无').press('Enter');
  await option('箭头').click();
  await option('箭头大小 — 50%').click();
  await expect(heads).toHaveCount(2);
  const sizes = () =>
    heads.evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().height));
  await expect
    .poll(sizes)
    .toEqual([expect.closeTo(original / 2, 0), expect.closeTo(original * 1.5, 0)]);
  await page.mouse.click(150, 520);
  await option('撤销').click();
  await expect
    .poll(sizes)
    .toEqual([expect.closeTo(original, 0), expect.closeTo(original * 1.5, 0)]);
  await option('重做').click();
  await expect
    .poll(sizes)
    .toEqual([expect.closeTo(original / 2, 0), expect.closeTo(original * 1.5, 0)]);
  // Redo updates the SVG before the asynchronous board save commits. Reloading
  // immediately can interrupt that write and reopen the preceding undo state.
  await page.waitForFunction(
    () =>
      new Promise<boolean>((resolve, reject) => {
        const open = indexedDB.open('Drawnix');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const store = db.transaction('drawnix_store').objectStore('drawnix_store');
          const read = store.get('main_board_content');
          read.onerror = () => reject(read.error);
          read.onsuccess = () => resolve(read.result?.children[0]?.source?.markerScale === 0.5);
          db.close();
        };
      })
  );
  await page.reload();
  await expect(shaft).toHaveAttribute('stroke-width', '4');
  await expect
    .poll(sizes)
    .toEqual([expect.closeTo(original / 2, 0), expect.closeTo(original * 1.5, 0)]);
});
