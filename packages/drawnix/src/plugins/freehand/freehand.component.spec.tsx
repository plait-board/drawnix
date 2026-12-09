import { Board, Wrapper } from '@plait-board/react-board';
import {
  ACTIVE_STROKE_WIDTH,
  BoardTransforms,
  cacheSelectedElements,
  PlaitBoard,
} from '@plait/core';
import { act, render } from '@testing-library/react';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FreehandShape } from './type';
import { createFreehandElement } from './utils';
import { withFreehand } from './with-freehand';

describe('freehand active drawing on viewport changes', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it.each([
    { zoom: 2, bounds: [200, 180, 240, 120] },
    { zoom: 0.5, bounds: [350, 270, 60, 30] },
  ])('draws one aligned outline on the final viewBox at zoom $zoom', async ({ zoom, bounds }) => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      }
    );
    const element = createFreehandElement(FreehandShape.feltTipPen, [
      [300, 240],
      [350, 270],
      [420, 300],
    ]);
    let board!: PlaitBoard;
    render(
      <Wrapper
        value={[element]}
        options={{}}
        plugins={[withFreehand]}
        viewport={{ zoom: 1, origination: [0, 0] }}
      >
        <Board
          afterInit={(initializedBoard) => {
            board = initializedBoard;
            cacheSelectedElements(board, [element]);
            // jsdom has no layout. The SVG moves with the scrollable viewport.
            const viewport = PlaitBoard.getViewportContainer(board);
            vi.spyOn(PlaitBoard.getBoardContainer(board), 'getBoundingClientRect').mockReturnValue(
              new DOMRect(0, 0, 800, 600)
            );
            vi.spyOn(PlaitBoard.getHost(board), 'getBoundingClientRect').mockImplementation(
              () => new DOMRect(-viewport.scrollLeft, -viewport.scrollTop)
            );
          }}
        />
      </Wrapper>
    );
    const host = PlaitBoard.getHost(board);
    const roughSVG = PlaitBoard.getRoughSVG(board);
    const drawRectangle = roughSVG.rectangle.bind(roughSVG);
    const viewBoxesAtDraw: (string | null)[] = [];
    const rectangle = vi.spyOn(roughSVG, 'rectangle').mockImplementation((...args) => {
      viewBoxesAtDraw.push(host.getAttribute('viewBox'));
      return drawRectangle(...args);
    });

    await act(async () => {
      BoardTransforms.updateZoom(board, zoom);
    });

    expect(viewBoxesAtDraw).toEqual([host.getAttribute('viewBox')]);
    const [x, y, width, height] = bounds;
    const padding = (ACTIVE_STROKE_WIDTH * zoom) / 2;
    expect(rectangle).toHaveBeenLastCalledWith(
      x - padding,
      y - padding,
      width + padding * 2,
      height + padding * 2,
      expect.objectContaining({ strokeWidth: ACTIVE_STROKE_WIDTH })
    );
  });
});
