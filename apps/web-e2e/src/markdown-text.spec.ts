import { expect, test, type Page } from '@playwright/test';

async function insertText(page: Page, source: string) {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto('/');
  const text = page.locator('.element-host [data-slate-editor]');
  const preview = text.locator('.plait-markdown');
  await page.locator('label[title="文本 — T"], label[aria-label="文本 — T"]').click();
  await page.mouse.click(350, 260);
  await expect(text).toBeVisible();
  if ((await text.getAttribute('contenteditable')) !== 'true') {
    await text.dblclick();
  }
  await expect(text).toBeFocused();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText(source);
  await expect(text).toHaveText(source);
  await page.mouse.click(100, 500);
  await expect(preview).toBeVisible();
  expect(errors).toEqual([]);
  return { text, preview, errors };
}

test('renders Markdown after editing, preserves its source and restores text alignment', async ({
  page,
}) => {
  const source = ['# Notes', '**Bold** and _italic_', '- [A link](https://example.org/)'].join(
    '\n'
  );
  const { text, preview, errors } = await insertText(page, source);
  await expect(preview.getByRole('heading')).toHaveText('Notes');
  await expect(preview.locator('strong')).toHaveText('Bold');
  await expect(preview.locator('em')).toHaveText('italic');
  await expect(preview.locator('li a')).toHaveAttribute('href', 'https://example.org/');
  await preview.locator('strong').click();
  for (const [label, value] of [
    ['右对齐', 'right'],
    ['左对齐', 'left'],
    ['居中对齐', 'center'],
  ]) {
    await page.getByRole('button', { name: label, exact: true }).click();
    await expect(preview).toHaveCSS('text-align', value);
  }
  await page.mouse.click(100, 500);
  await preview.getByRole('heading').dblclick();
  await expect(text).toHaveAttribute('contenteditable', 'true');
  await expect(preview).toHaveCount(0);
  expect(await text.textContent()).toBe(source);
  await page.mouse.click(100, 500);
  await expect(preview).toBeVisible();
  await page.reload();
  await expect(preview.locator('strong')).toHaveText('Bold');
  await expect(preview).toHaveCSS('text-align', 'center');
  expect(errors).toEqual([]);
});

test('a long heading stays clear of the selection toolbar', async ({ page }) => {
  const { text } = await insertText(page, '# Architecture overview on Drawnix');
  const heading = text.getByRole('heading');
  await heading.click();
  const toolbar = page.locator('.popup-toolbar');
  await expect(toolbar).toBeVisible();
  await expect
    .poll(async () => {
      const a = await heading.boundingBox();
      const b = await toolbar.boundingBox();
      if (!a || !b || !b.x || !b.y) return false;
      return (
        b.x >= a.x + a.width - 1 ||
        b.x + b.width <= a.x + 1 ||
        b.y >= a.y + a.height - 1 ||
        b.y + b.height <= a.y + 1
      );
    })
    .toBe(true);
});

test('renders tables and task lists while preserving the editable source', async ({ page }) => {
  const source = [
    '| Item | Qty |',
    '| :--- | ---: |',
    '| **A** | 24 |',
    '',
    '- [x] Done',
    '- [ ] ~~Later~~',
  ].join('\n');
  const { text, preview, errors } = await insertText(page, source);
  await expect(preview.getByRole('columnheader')).toHaveText(['Item', 'Qty']);
  await expect(preview.locator('td').last()).toHaveCSS('text-align', 'right');
  await expect(preview.locator('td strong')).toHaveText('A');
  await expect(preview.getByRole('checkbox', { checked: true })).toHaveCount(1);
  await expect(preview.getByRole('checkbox', { checked: false })).toHaveCount(1);
  await expect(preview.locator('del')).toHaveText('Later');
  await preview.locator('td strong').dblclick();
  await expect(text).toHaveAttribute('contenteditable', 'true');
  expect(await text.textContent()).toBe(source);
  expect(errors).toEqual([]);
});

test('keeps text alignment controls accessible on a narrow canvas', async ({ page }) => {
  const { preview, errors } = await insertText(page, '# 标题');
  await page.setViewportSize({ width: 320, height: 640 });
  const heading = preview.getByRole('heading');
  await heading.click();
  const left = page.getByRole('button', { name: '左对齐', exact: true });
  const right = page.getByRole('button', { name: '右对齐', exact: true });
  await expect(left).toBeInViewport({ ratio: 1 });
  await expect(right).toBeInViewport({ ratio: 1 });
  await left.press('End');
  await expect(right).toBeFocused();
  await right.press('Enter');
  await expect(right).toHaveAttribute('aria-pressed', 'true');
  await expect(preview).toHaveCSS('text-align', 'right');
  expect(errors).toEqual([]);
});
