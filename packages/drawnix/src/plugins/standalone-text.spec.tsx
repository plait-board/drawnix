import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { getFirstTextManage, withText } from '@plait/common';
import {
  getRectangleByElements,
  RectangleClient,
  setupTestingBoard,
  toSvgData,
  withHistory,
  withOptions,
} from '@plait/core';
import {
  BasicShapes,
  createGeometryElement,
  GeometryComponent,
  getTextRectangle,
  PlaitDrawElement,
  withDraw,
} from '@plait/draw';
import { Node, Transforms } from 'slate';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { withTextPreviewBounds } from '../../../react-board/src/plugins/standalone-text';
import { withReact } from '../../../react-board/src/plugins/with-react';
import { observeTextBounds } from '../components/toolbar/popup-toolbar/observe-text-bounds';
import { PopupTextAlignment } from '../components/toolbar/popup-toolbar/text-alignment';
import { I18nProvider } from '../i18n';

describe('Plait standalone text bridge', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('SVGForeignObjectElement', class extends SVGElement {});
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      measureText: () => ({ width: 8 }),
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(72);
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(128);
  });

  afterEach(() => {
    cleanup();
    act(() => {
      vi.runOnlyPendingTimers();
    });
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  async function mount(
    shape: BasicShapes,
    autoSize = true,
    title = '# Title',
    end: [number, number] = [100, 40]
  ) {
    const element = createGeometryElement(shape, [[0, 0], end], title);
    if (PlaitDrawElement.isText(element)) element.autoSize = autoSize;
    const fixture = setupTestingBoard([withOptions, withHistory, withDraw], [element], {
      selectedElements: [element],
      withRoughSVG: true,
    });
    const original = vi.spyOn(fixture.board, 'getRectangle');
    withTextPreviewBounds(fixture.board);
    const board = withReact(withText(fixture.board));
    const component = new GeometryComponent();
    component.context = {
      board,
      element,
      parent: board,
      index: 0,
      selected: true,
      hasThemeChanged: false,
    };
    component.initializeGenerator();
    await act(async () => component.textGenerator.draw(component.getElementG()));
    const manager = getFirstTextManage(element);
    // jsdom omits imported stylesheets. Plait reads this computed size on each edit.
    manager.foreignObject.querySelector<HTMLElement>('.plait-text-container')!.style.fontSize =
      '14px';
    const sync = () => {
      const next = board.children[0];
      if (!PlaitDrawElement.isText(next)) throw new Error('Expected standalone text');
      const previous = component.element;
      component.context = { ...component.context, element: next };
      component.updateText(previous, next);
    };
    const destroy = () => {
      manager.destroy();
      fixture.destroy();
    };
    return { board, manager, element, component, original, sync, destroy };
  }

  it('covers a wide heading in selection, hit tests, toolbar placement and export', async () => {
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(382);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(31);
    const { board, manager, element, component, original, destroy } = await mount(
      BasicShapes.text,
      true,
      '# Architecture overview on Drawnix',
      [227, 20]
    );
    const toolbarRight = vi.fn(() => {
      const rect = getRectangleByElements(board, [element], false);
      return rect.x + rect.width;
    });
    const disconnect = observeTextBounds([element], toolbarRight);
    const saved = JSON.stringify(board.children);
    const text = getTextRectangle(board, element);
    const right = text.x + text.width;
    original.mockClear();
    const bounds = getRectangleByElements(board, [element], false);
    expect(original).toHaveBeenCalledWith(element);
    expect(bounds.x + bounds.width).toBeGreaterThanOrEqual(right);
    expect(bounds.height).toBe(31);
    expect(component.activeGenerator.options.getRectangle(element)).toEqual(bounds);
    expect(board.isHit(element, [right - 2, 10], true)).toBe(true);
    expect(board.isInsidePoint(element, [right - 2, 10])).toBe(true);
    expect(board.isRectangleHit(element, { anchor: [right - 5, 5], focus: [right + 5, 25] })).toBe(
      true
    );
    const svg = await toSvgData(board, { elements: [element], padding: 0 });
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
    expect(Number(doc.documentElement.getAttribute('width'))).toBe(bounds.width);
    expect(doc.querySelector('h1')?.getAttribute('style')).toContain('margin: 0');
    await act(async () => {
      manager.edit();
    });
    expect(toolbarRight).toHaveLastReturnedWith(227);
    expect(board.getRectangle(element)).toEqual(
      RectangleClient.getRectangleByPoints(element.points)
    );
    await act(async () => {
      manager.exitCallback?.();
    });
    expect(toolbarRight).toHaveLastReturnedWith(bounds.x + bounds.width);
    disconnect?.();
    expect(board.getRectangle(element)).toEqual(bounds);
    expect(board.history.undos).toHaveLength(0);
    expect(JSON.stringify(board.children)).toBe(saved);
    destroy();
  });

  it('measures the preview and restores source bounds without creating history', async () => {
    const { board, manager, element, destroy } = await mount(BasicShapes.text);
    const box = manager.foreignObject;
    expect(box.querySelector('h1')?.textContent).toBe('Title');
    expect(getTextRectangle(board, element)).toMatchObject({ width: 128, height: 72 });
    expect(box.getAttribute('height')).toBe('72');
    await act(async () => {
      manager.edit();
    });
    expect(box.querySelector('[contenteditable=true]')?.textContent).toBe('# Title');
    expect(getTextRectangle(board, element)).toMatchObject({ width: 56, height: 20 });
    expect(box.getAttribute('height')).toBe('20');
    await act(async () => {
      manager.exitCallback?.();
    });
    expect(box.querySelector('h1')?.textContent).toBe('Title');
    expect(box.getAttribute('height')).toBe('72');
    expect(board.history.undos).toHaveLength(0);
    destroy();
  });

  it('round trips a real Slate edit through Plait, reopens the source and previews undo', async () => {
    const { board, manager, sync, destroy } = await mount(BasicShapes.text);
    const source = '**updated**\n> \\*quote\\*';
    const box = manager.foreignObject;
    await act(async () => {
      manager.edit();
    });
    await act(async () => {
      // Plait defers touch selection until the next tick in jsdom.
      vi.advanceTimersByTime(0);
      Transforms.select(manager.editor, [0]);
      manager.editor.insertText(source);
    });
    await act(async () => {
      sync();
    });
    expect(JSON.parse(JSON.stringify(board.children[0].text)).children).toEqual([{ text: source }]);
    await act(async () => {
      manager.exitCallback?.();
    });
    expect(box.querySelector('strong')?.textContent).toBe('updated');
    expect(box.querySelector('blockquote')?.textContent).toBe('*quote*');
    expect(box.getAttribute('height')).toBe('72');
    await act(async () => {
      manager.edit();
    });
    expect(box.querySelector('[contenteditable=true]')?.textContent).toBe(source);
    await act(async () => {
      manager.exitCallback?.();
    });
    await act(async () => {
      board.undo();
      sync();
    });
    expect(box.querySelector('h1')?.textContent).toBe('Title');
    expect(Node.string(manager.editor)).toBe('# Title');
    destroy();
  });

  it('keeps a manually resized width while measuring the rendered height', async () => {
    const { board, manager, element, destroy } = await mount(BasicShapes.text, false);
    const box = manager.foreignObject;
    const width = getTextRectangle(board, element).width;
    expect(width).toBeLessThan(100);
    expect(box.getAttribute('width')).toBe(String(width));
    expect(box.getAttribute('height')).toBe('72');
    expect(box.querySelector<HTMLElement>('.plait-markdown')?.style.width).toBe('');
    destroy();
  });

  it('aligns through the active editor and preserves the source for undo', async () => {
    const { board, manager, element, destroy } = await mount(BasicShapes.text);
    await act(async () => {
      manager.edit();
    });
    const view = render(
      <I18nProvider initialLanguage="en">
        <PopupTextAlignment board={board} elements={[element]} />
      </I18nProvider>
    );
    await act(async () => {
      fireEvent.click(view.getByRole('button', { name: 'Align center' }));
    });
    expect(Node.string(manager.editor)).toBe('# Title');
    expect(board.children[0].text.align).toBe('center');
    expect(
      manager.foreignObject.querySelector<HTMLElement>('[data-slate-node="element"]')?.style
        .textAlign
    ).toBe('center');
    await act(async () => {
      manager.exitCallback?.();
    });
    board.undo();
    expect(board.children[0].text).toEqual(element.text);
    destroy();
  });

  it('keeps Markdown-looking geometry labels on the existing Slate path', async () => {
    const { manager, destroy } = await mount(BasicShapes.rectangle);
    expect(manager.foreignObject.querySelector('h1')).toBeNull();
    expect(manager.foreignObject.textContent).toBe('# Title');
    destroy();
  });
});
