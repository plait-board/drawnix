import { computePosition, platform, type Rect } from '@floating-ui/react';
import { describe, expect, it } from 'vitest';
import { popupToolbarPlacement } from './popup-toolbar';

const toolbar = { width: 312, height: 46 };

async function positionToolbar(width: number, selection: Rect) {
  const viewport = { x: 0, y: 0, width, height: 640 };
  const { x, y } = await computePosition(
    { getBoundingClientRect: () => DOMRect.fromRect(selection) },
    document.createElement('div'),
    {
      ...popupToolbarPlacement,
      platform: {
        ...platform,
        getDimensions: () => toolbar,
        getClippingRect: () => viewport,
      },
    }
  );
  expect(x).toBeGreaterThanOrEqual(4);
  expect(x + toolbar.width).toBeLessThanOrEqual(viewport.width - 4);
  expect(y).toBeGreaterThanOrEqual(4);
  expect(y + toolbar.height).toBeLessThanOrEqual(viewport.height - 4);
  return { x, y };
}

describe('selection toolbar placement', () => {
  it('keeps the desktop gap and top alignment when there is room on the right', async () => {
    const selection = { x: 200, y: 120, width: 240, height: 48 };
    expect(await positionToolbar(1280, selection)).toEqual({
      x: selection.x + selection.width + 32,
      y: selection.y,
    });
  });

  it('uses the left side before moving above or below on desktop', async () => {
    const selection = { x: 1080, y: 120, width: 180, height: 48 };
    const { x, y } = await positionToolbar(1280, selection);
    expect(x + toolbar.width).toBe(selection.x - 32);
    expect(y).toBe(selection.y);
  });

  it('stays clear of a short selection near the right edge on mobile', async () => {
    const selection = { x: 280, y: 240, width: 96, height: 40 };
    const { y } = await positionToolbar(390, selection);
    expect(y >= selection.y + selection.height || y + toolbar.height <= selection.y).toBe(true);
  });

  it.each([320, 390])('clears a long heading at both edges of a %dpx viewport', async (width) => {
    const heading = { x: -60, y: 8, width: 620, height: 64 };
    const below = await positionToolbar(width, heading);
    expect(below.y).toBeGreaterThanOrEqual(heading.y + heading.height);

    const bottom = { ...heading, y: 568 };
    const above = await positionToolbar(width, bottom);
    expect(above.y + toolbar.height).toBeLessThanOrEqual(bottom.y);
  });

  it('keeps the controls reachable even when the selection fills the viewport', async () => {
    await positionToolbar(320, { x: 0, y: 0, width: 320, height: 640 });
  });
});
