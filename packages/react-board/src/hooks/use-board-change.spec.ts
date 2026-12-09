import { CommonElementFlavour } from '@plait/common';
import {
  BoardTransforms,
  initializeViewBox,
  initializeViewportOffset,
  isFromScrolling,
  isFromViewportChange,
  ListRender,
  PlaitBoard,
  PlaitElement,
  RectangleClient,
  setupTestingBoard,
  Transforms,
  withBoard,
} from '@plait/core';
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { useBoardChange } from './use-board-change';
import useBoardEvent from './use-board-event';

function setup() {
  const element: PlaitElement = {
    id: 'box',
    points: [
      [300, 240],
      [420, 300],
    ],
  };
  const fixture = setupTestingBoard([withBoard], [element], { selectedElements: [element] });
  const { board } = fixture;
  const host = PlaitBoard.getHost(board);
  const viewport = PlaitBoard.getViewportContainer(board) as HTMLDivElement;
  const calls: { phase: string; viewBox: string | null }[] = [];
  const record = (phase: string) => calls.push({ phase, viewBox: host.getAttribute('viewBox') });

  class TestComponent extends CommonElementFlavour {
    initialize() {
      super.initialize();
      this.getRef().updateActiveSection = () => record('refresh');
    }

    onContextChanged() {
      record('render');
    }
  }

  board.drawElement = () => TestComponent;
  board.getRectangle = (node) => RectangleClient.getRectangleByPoints(node.points!);
  board.viewport = { zoom: 1, origination: [0, 0] };
  vi.spyOn(PlaitBoard.getBoardContainer(board), 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, 800, 600)
  );
  initializeViewBox(board);
  initializeViewportOffset(board);
  const listRender = new ListRender(board);
  listRender.initialize(board.children, {
    board,
    parent: board,
    parentG: PlaitBoard.getElementHost(board),
  });

  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    }
  );
  const { unmount } = renderHook(() => {
    useBoardChange(board, listRender, () => {});
    useBoardEvent(board, { current: viewport });
  });
  onTestFinished(() => {
    unmount();
    listRender.destroy();
    fixture.destroy();
  });
  return { board, host, viewport, calls };
}

describe('board change rendering order', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('renders a selection change once with the existing viewBox', async () => {
    const { board, host, calls } = setup();
    const before = host.getAttribute('viewBox');
    const setAttribute = vi.spyOn(host, 'setAttribute');

    await act(async () => {
      Transforms.setSelection(board, { anchor: [0, 0], focus: [10, 10] });
    });

    expect(calls).toEqual([{ phase: 'render', viewBox: before }]);
    expect(setAttribute).not.toHaveBeenCalledWith('viewBox', expect.any(String));
  });

  it('finalizes zoom before the single render', async () => {
    const { board, host, calls } = setup();
    const before = host.getAttribute('viewBox');

    await act(async () => {
      BoardTransforms.updateZoom(board, 2);
    });

    const after = host.getAttribute('viewBox');
    expect(after).not.toBe(before);
    expect(calls).toEqual([{ phase: 'render', viewBox: after }]);
  });

  it('consumes a viewport-driven scroll event before handling a user scroll', async () => {
    const { board, host, viewport, calls } = setup();
    // Give jsdom a scrollable interior so Plait marks the first scroll as programmatic.
    Object.defineProperties(viewport, {
      scrollWidth: { value: 1600 },
      offsetWidth: { value: 800 },
      scrollHeight: { value: 1200 },
      offsetHeight: { value: 600 },
    });
    await act(async () => {
      BoardTransforms.updateViewport(board, [10, 20]);
    });
    expect(isFromViewportChange(board)).toBe(true);
    calls.length = 0;
    await act(async () => {
      viewport.dispatchEvent(new Event('scroll'));
    });
    expect(isFromViewportChange(board)).toBe(false);
    expect(calls).toEqual([]);

    const before = host.getAttribute('viewBox');
    const setAttribute = vi.spyOn(host, 'setAttribute');
    await act(async () => {
      viewport.scrollLeft += 40;
      viewport.scrollTop += 30;
      viewport.dispatchEvent(new Event('scroll'));
    });

    expect(board.viewport.origination).toEqual([50, 50]);
    expect(isFromScrolling(board)).toBe(false);
    expect(setAttribute).not.toHaveBeenCalledWith('viewBox', expect.any(String));
    expect(calls).toEqual([{ phase: 'render', viewBox: before }]);
  });

  it('clears the scroll flag when a write at the left edge is clamped', async () => {
    const { board, viewport } = setup();
    let left = 0;
    Object.defineProperty(viewport, 'scrollLeft', {
      get: () => left,
      set: (value: number) => {
        left = Math.max(0, value);
      },
    });
    await act(async () => {
      viewport.dispatchEvent(new Event('scroll'));
    });
    const [x, y] = board.viewport.origination!;

    await act(async () => {
      BoardTransforms.updateViewport(board, [x - 40, y]);
    });

    expect(board.viewport.origination).toEqual([x, y]);
    expect(isFromScrolling(board)).toBe(false);
  });

  it('renders changed content before updating the viewBox and refreshing the selection', async () => {
    const { board, host, calls } = setup();
    const before = host.getAttribute('viewBox');

    await act(async () => {
      Transforms.setNode(
        board,
        {
          points: [
            [2000, 1600],
            [2120, 1660],
          ],
        },
        [0]
      );
    });

    const after = host.getAttribute('viewBox');
    expect(after).not.toBe(before);
    expect(calls).toEqual([
      { phase: 'render', viewBox: before },
      { phase: 'refresh', viewBox: after },
    ]);
  });
});
