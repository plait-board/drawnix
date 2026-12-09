import { expect, Page, test } from '@playwright/test';
import type { PlaitElement } from '@plait/core';

const rectangles = (): PlaitElement[] =>
  (
    [
      {
        id: 'a',
        type: 'geometry',
        shape: 'rectangle',
        points: [
          [100, 100],
          [180, 160],
        ],
      },
      {
        id: 'b',
        type: 'geometry',
        shape: 'rectangle',
        points: [
          [260, 210],
          [300, 250],
        ],
      },
      {
        id: 'c',
        type: 'geometry',
        shape: 'rectangle',
        points: [
          [500, 360],
          [620, 440],
        ],
      },
    ] satisfies PlaitElement[]
  ).map((element, index) => ({
    ...element,
    fill: ['#f5d6a5', '#a5d8ff', '#c5e1a5'][index],
    text: { children: [{ text: String.fromCharCode(65 + index) }] },
  }));

async function seedBoard(page: Page, children: PlaitElement[]) {
  await page.goto('/');
  await expect(page.locator('.drawnix')).toBeVisible();
  await page.evaluate(async (children) => {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open('Drawnix');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const transaction = db.transaction('drawnix_store', 'readwrite');
        transaction
          .objectStore('drawnix_store')
          .put({ children, viewport: { zoom: 1, origination: [0, 0] } }, 'main_board_content');
        transaction.oncomplete = () => {
          db.close();
          resolve();
        };
        transaction.onerror = () => {
          db.close();
          reject(transaction.error);
        };
      };
    });
  }, children);
  await page.reload();
  await expect(page.locator('.element-host > g[plait-data-id="a"]')).toBeVisible();
}

async function savedChildren(page: Page): Promise<PlaitElement[]> {
  return page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open('Drawnix');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const transaction = db.transaction('drawnix_store', 'readonly');
          const read = transaction.objectStore('drawnix_store').get('main_board_content');
          read.onsuccess = () => resolve(read.result.children);
          read.onerror = () => reject(read.error);
          transaction.oncomplete = () => db.close();
        };
      })
  );
}

async function selectObjects(page: Page, ids: string[]) {
  const boxes = await Promise.all(
    ids.map((id) => page.locator(`.element-host > g[plait-data-id="${id}"]`).boundingBox())
  );
  const bounds = boxes.map((box) => {
    expect(box).not.toBeNull();
    return box!;
  });
  await page.getByRole('radio', { name: '选择 — V', exact: true }).locator('..').click();
  await page.mouse.move(
    Math.min(...bounds.map((box) => box.x)) - 10,
    Math.min(...bounds.map((box) => box.y)) - 10
  );
  await page.mouse.down();
  await page.mouse.move(
    Math.max(...bounds.map((box) => box.x + box.width)) + 10,
    Math.max(...bounds.map((box) => box.y + box.height)) + 10,
    { steps: 8 }
  );
  await page.mouse.up();
}

async function arrange(page: Page, label: string) {
  await page.getByRole('button', { name: '对齐与分布', exact: true }).click();
  await page.getByRole('button', { name: label, exact: true }).click();
  await expect(page.getByRole('button', { name: label, exact: true })).toBeHidden();
}

async function renderedBounds(page: Page, id: string) {
  return page.locator(`.element-host > g[plait-data-id="${id}"]`).evaluate((element) => {
    const { x, y, width, height } = (element as SVGGraphicsElement).getBBox();
    return { x, y, width, height };
  });
}

async function expectSelectionBounds(page: Page) {
  await expect
    .poll(async () => {
      const objects = await Promise.all(
        ['a', 'b', 'c'].map((id) =>
          page.locator(`.element-host > g[plait-data-id="${id}"]`).boundingBox()
        )
      );
      const selection = await page
        .locator('.board-active-svg .selection-rectangle-bounding')
        .boundingBox();
      if (!selection || objects.some((object) => !object)) return Infinity;
      const left = Math.min(...objects.map((object) => object!.x));
      const top = Math.min(...objects.map((object) => object!.y));
      const right = Math.max(...objects.map((object) => object!.x + object!.width));
      const bottom = Math.max(...objects.map((object) => object!.y + object!.height));
      return Math.max(
        Math.abs(selection.x - left),
        Math.abs(selection.y - top),
        Math.abs(selection.x + selection.width - right),
        Math.abs(selection.y + selection.height - bottom)
      );
    })
    .toBeLessThan(4);
  await expect
    .poll(() =>
      page
        .locator('.plait-board-container')
        .evaluate((element) => [element.scrollLeft, element.scrollTop])
    )
    .toEqual([0, 0]);
}

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

for (const [label, expected] of [
  [
    '左对齐',
    [
      [100, 100],
      [100, 210],
      [100, 360],
    ],
  ],
  [
    '水平居中',
    [
      [320, 100],
      [340, 210],
      [300, 360],
    ],
  ],
  [
    '右对齐',
    [
      [540, 100],
      [580, 210],
      [500, 360],
    ],
  ],
  [
    '顶对齐',
    [
      [100, 100],
      [260, 100],
      [500, 100],
    ],
  ],
  [
    '垂直居中',
    [
      [100, 240],
      [260, 250],
      [500, 230],
    ],
  ],
  [
    '底对齐',
    [
      [100, 380],
      [260, 400],
      [500, 360],
    ],
  ],
  [
    '横向均匀分布',
    [
      [100, 100],
      [320, 210],
      [500, 360],
    ],
  ],
  [
    '纵向均匀分布',
    [
      [100, 100],
      [260, 240],
      [500, 360],
    ],
  ],
] as const) {
  test(`${label}: renders, undoes, redoes and persists the arrangement`, async ({ page }) => {
    await seedBoard(page, rectangles());
    await selectObjects(page, ['a', 'b', 'c']);
    await arrange(page, label);
    await expect
      .poll(async () => (await savedChildren(page)).map((element) => element.points![0]))
      .toEqual(expected);
    const arranged = await savedChildren(page);
    await expectSelectionBounds(page);
    // Check the rendered SVG bounds as well as the saved model. The selected
    // objects retain their size, with a small allowance for stroke bounds.
    for (const [index, id] of ['a', 'b', 'c'].entries()) {
      await expect
        .poll(async () => Math.abs((await renderedBounds(page, id)).x - expected[index][0]))
        .toBeLessThan(4);
      await expect
        .poll(async () => Math.abs((await renderedBounds(page, id)).y - expected[index][1]))
        .toBeLessThan(4);
    }
    await page.getByRole('button', { name: '撤销', exact: true }).click();
    await expect.poll(() => savedChildren(page)).toEqual(rectangles());
    await page.getByRole('button', { name: '重做', exact: true }).click();
    await expect.poll(() => savedChildren(page)).toEqual(arranged);
    await page.reload();
    await expect(page.locator('.element-host > g[plait-data-id="a"]')).toBeVisible();
    expect(await savedChildren(page)).toEqual(arranged);
  });
}

test('selection count controls availability and the menu works from the keyboard', async ({
  page,
}) => {
  await seedBoard(page, rectangles());
  await selectObjects(page, ['a']);
  await expect(page.getByRole('button', { name: '对齐与分布', exact: true })).toBeHidden();
  await selectObjects(page, ['a', 'b']);
  const trigger = page.getByRole('button', { name: '对齐与分布', exact: true });
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: '横向均匀分布', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: '纵向均匀分布', exact: true })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: '左对齐', exact: true })).toBeHidden();
  await trigger.focus();
  await page.keyboard.press('Space');
  await page.getByRole('button', { name: '左对齐', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await savedChildren(page))[1].points![0]).toEqual([100, 210]);
});

test('the alignment controls remain reachable in a narrow viewport', async ({ page }) => {
  await page.setViewportSize({ width: 720, height: 900 });
  await seedBoard(page, rectangles());
  await selectObjects(page, ['a', 'b', 'c']);
  const trigger = page.getByRole('button', { name: '对齐与分布', exact: true });
  await expect(trigger).toBeInViewport();
  await arrange(page, '左对齐');
  await expect
    .poll(async () => (await savedChildren(page)).map((element) => element.points![0][0]))
    .toEqual([100, 100, 100]);
});

test('image, text and freehand selections expose alignment and distribution', async ({ page }) => {
  const children = rectangles();
  children[0] = {
    id: 'a',
    type: 'image',
    points: children[0].points,
    url:
      'data:image/svg+xml,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="60"><rect width="80" height="60" fill="purple"/></svg>'
      ),
  };
  children[1] = { ...children[1], shape: 'text', autoSize: false };
  children[2] = {
    id: 'c',
    type: 'freehand',
    shape: 'nibPen',
    points: [
      [500, 360],
      [560, 400],
      [620, 440],
    ],
    strokeWidth: 4,
    strokeColor: '#333',
  };
  await seedBoard(page, children);
  await selectObjects(page, ['a', 'b', 'c']);
  await arrange(page, '顶对齐');
  await expect
    .poll(async () => (await savedChildren(page)).map((element) => element.points![0][1]))
    .toEqual([100, 100, 100]);
  await arrange(page, '横向均匀分布');
  await expect.poll(async () => (await savedChildren(page))[1].points![0]).toEqual([320, 100]);
  await expect(page.locator('.element-host .foreign-object-image img')).toBeVisible();
});

test('nested groups align intact and explain why distribution is unavailable', async ({ page }) => {
  const children = rectangles();
  children[0].groupId = 'inner';
  children[1].groupId = 'outer';
  children.push({ id: 'inner', type: 'group', groupId: 'outer' }, { id: 'outer', type: 'group' });
  await seedBoard(page, children);
  await selectObjects(page, ['a', 'b']);
  await expect(page.getByRole('button', { name: '对齐与分布', exact: true })).toBeHidden();
  await selectObjects(page, ['a', 'b', 'c']);
  await page.getByRole('button', { name: '对齐与分布', exact: true }).click();
  const distribute = page.getByRole('button', { name: '横向均匀分布', exact: true });
  await expect(distribute).toBeDisabled();
  await expect(distribute).toHaveAttribute('title', '请先取消组合再进行均匀分布');
  await page.getByRole('button', { name: '右对齐', exact: true }).click();
  await expect
    .poll(async () => (await savedChildren(page)).slice(0, 3).map((element) => element.points![0]))
    .toEqual([
      [420, 100],
      [580, 210],
      [500, 360],
    ]);
  await page.getByRole('button', { name: '撤销', exact: true }).click();
  await expect.poll(() => savedChildren(page)).toEqual(children);
});

for (const shape of ['straight', 'elbow', 'curve']) {
  test(`selected ${shape} connectors follow aligned shapes without affecting their layout`, async ({
    page,
  }) => {
    const children = rectangles();
    const line: PlaitElement = {
      id: 'line',
      type: 'arrow-line',
      shape,
      points: [
        [180, 130],
        [500, 400],
      ],
      source: { boundId: 'a', connection: [1, 0.5], marker: 'none' },
      target: { boundId: 'c', connection: [0, 0.5], marker: 'none' },
      texts: [],
    };
    children.push(line);
    await seedBoard(page, children);
    await selectObjects(page, ['a', 'b', 'c']);
    await arrange(page, '顶对齐');
    await expect
      .poll(async () =>
        (await savedChildren(page)).slice(0, 3).map((element) => element.points![0][1])
      )
      .toEqual([100, 100, 100]);
    expect((await savedChildren(page))[3]).toEqual(line);
    const renderedEndpoints = () =>
      page
        .locator('.element-host > g[plait-data-id="line"] path')
        .first()
        .evaluate((element) => {
          const path = element as SVGPathElement;
          const start = path.getPointAtLength(0);
          const end = path.getPointAtLength(path.getTotalLength());
          return [
            [Math.round(start.x), Math.round(start.y)],
            [Math.round(end.x), Math.round(end.y)],
          ];
        });
    await expect.poll(renderedEndpoints).toEqual([
      [180, 130],
      [500, 140],
    ]);
    await page.getByRole('button', { name: '撤销', exact: true }).click();
    await expect.poll(() => savedChildren(page)).toEqual(children);
    await expect.poll(renderedEndpoints).toEqual(line.points);
  });
}

test('a mind map moves with its children when aligned with drawings', async ({ page }) => {
  const children = rectangles();
  children[1] = {
    id: 'b',
    type: 'mind',
    layout: 'right',
    points: [[260, 210]],
    data: { topic: { children: [{ text: 'Root' }] } },
    children: [
      {
        id: 'branch',
        type: 'mind_child',
        data: { topic: { children: [{ text: 'Child' }] } },
        children: [],
      },
    ],
  };
  await seedBoard(page, children);
  const branch = page.locator('g[plait-data-id="branch"]');
  const before = await branch.boundingBox();
  await selectObjects(page, ['a', 'b', 'c']);
  await arrange(page, '顶对齐');
  await expect.poll(async () => (await savedChildren(page))[1].points).toEqual([[260, 100]]);
  const after = await branch.boundingBox();
  expect(Math.abs(after!.x - before!.x)).toBeLessThan(1);
  expect(Math.abs(after!.y - before!.y + 110)).toBeLessThan(1);
  await page.getByRole('button', { name: '撤销', exact: true }).click();
  await expect.poll(() => savedChildren(page)).toEqual(children);
});
