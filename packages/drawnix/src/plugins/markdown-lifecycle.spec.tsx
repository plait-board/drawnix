import { act } from '@testing-library/react';
import { getFirstTextManage, withText } from '@plait/common';
import {
  ListRender,
  PlaitBoard,
  setupTestingBoard,
  Transforms,
  withHistory,
  withOptions,
} from '@plait/core';
import { BasicShapes, createGeometryElement, getTextRectangle, withDraw } from '@plait/draw';
import { Node, Transforms as SlateTransforms } from 'slate';
import { expect, it, onTestFinished, vi } from 'vitest';
import { withTextPreviewBounds } from '../../../react-board/src/plugins/standalone-text';
import { withReact } from '../../../react-board/src/plugins/with-react';

async function mountPreview() {
  vi.useFakeTimers();
  vi.stubGlobal('SVGForeignObjectElement', class extends SVGElement {});
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    measureText: () => ({ width: 8 }),
  } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(128);
  const observed = new Map<() => void, Element>();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private readonly notify: () => void) {}
      observe(target: Element) {
        observed.set(this.notify, target);
      }
      disconnect() {
        observed.delete(this.notify);
      }
    }
  );

  const element = createGeometryElement(
    BasicShapes.text,
    [
      [0, 0],
      [40, 40],
    ],
    '# Title'
  );
  const fixture = setupTestingBoard([withOptions, withHistory, withDraw], [element], {
    selectedElements: [element],
    withRoughSVG: true,
  });
  const board = withReact(withText(withTextPreviewBounds(fixture.board)));
  const list = new ListRender(board);
  const parentG = PlaitBoard.getElementHost(board);
  const layout = { height: 72 };
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(
    function (this: HTMLElement) {
      return parentG.contains(this) ? layout.height : 0;
    }
  );
  const resizeCallback = (box: SVGForeignObjectElement) => {
    expect(observed.size).toBe(1);
    const [[notify, target]] = observed;
    expect(target).toBe(box.querySelector('.plait-markdown'));
    return notify;
  };
  const sync = () =>
    act(async () => {
      list.update(board.children, { board, parent: board, parentG });
      // The React bridge defers root.unmount() until the next tick.
      vi.advanceTimersByTime(0);
    });
  onTestFinished(() => {
    act(() => {
      list.destroy();
      vi.runOnlyPendingTimers();
    });
    fixture.destroy();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const source = getTextRectangle(board, element);
  const bounds = board.getRectangle(element);
  await sync();
  const manager = getFirstTextManage(element);
  const pendingResize = resizeCallback(manager.foreignObject);
  expect(getTextRectangle(board, element).height).toBe(72);
  return {
    board,
    element,
    manager,
    sync,
    observed,
    layout,
    source,
    bounds,
    pendingResize,
    resizeCallback,
  };
}

it('clears Markdown measurements on deletion and restores a live editable preview on undo', async () => {
  const view = await mountPreview();
  const { board, element, sync } = view;
  const oldUpdate = vi.spyOn(view.manager, 'updateRectangle');
  view.pendingResize();
  expect(oldUpdate).not.toHaveBeenCalled();
  board.deleteFragment([element]);
  await sync();
  expect(board.children).toHaveLength(0);
  expect(view.manager.foreignObject.childElementCount).toBe(0);
  expect(view.observed.size).toBe(0);
  expect(getTextRectangle(board, element)).toEqual(view.source);
  expect(board.getRectangle(element)).toEqual(view.bounds);

  board.undo();
  await sync();
  expect(board.children).toEqual([element]);
  const restored = getFirstTextManage(board.children[0]);
  const box = restored.foreignObject;
  expect(box.querySelector('h1')?.textContent).toBe('Title');
  const resize = view.resizeCallback(box);
  view.layout.height = 96;
  resize();
  // A delivery queued before deletion must leave the restored paragraph alone.
  view.pendingResize();
  expect(getTextRectangle(board, board.children[0]).height).toBe(96);
  expect(box.getAttribute('height')).toBe('96');
  expect(oldUpdate).not.toHaveBeenCalled();

  box.querySelector<HTMLElement>('.plait-text-container')!.style.fontSize = '14px';
  await act(async () => {
    restored.edit();
  });
  expect(view.observed.size).toBe(0);
  expect(box.querySelector('[contenteditable=true]')?.textContent).toBe('# Title');
  await act(async () => {
    vi.advanceTimersByTime(0);
    SlateTransforms.select(restored.editor, [0]);
    restored.editor.insertText('**Recovered**');
  });
  await sync();
  expect(Node.string(board.children[0].text)).toBe('**Recovered**');
  await act(async () => {
    restored.exitCallback?.();
  });
  expect(box.querySelector('strong')?.textContent).toBe('Recovered');
  expect(view.resizeCallback(box)).not.toBe(resize);
});

it('remeasures a replacement label and releases the preview observer for the shared paragraph', async () => {
  const view = await mountPreview();
  const { board, element, sync } = view;
  const label = createGeometryElement(
    BasicShapes.rectangle,
    [
      [0, 0],
      [160, 60],
    ],
    ''
  );
  label.text = element.text;
  Transforms.removeNode(board, [0]);
  Transforms.insertNode(board, label, [0]);
  await sync();
  const box = getFirstTextManage(label).foreignObject;
  expect(box.textContent).toBe('# Title');
  expect(getTextRectangle(board, label).height).toBe(view.source.height);
  expect(box.getAttribute('height')).toBe(String(view.source.height));
  expect(box.querySelector('.plait-markdown')).toBeNull();
  expect(view.observed.size).toBe(0);

  board.undo();
  await sync();
  expect(box.childElementCount).toBe(0);
  const restored = getFirstTextManage(board.children[0]);
  expect(restored.foreignObject.getAttribute('height')).toBe(String(view.layout.height));
  expect(view.resizeCallback(restored.foreignObject)).not.toBe(view.pendingResize);
});
