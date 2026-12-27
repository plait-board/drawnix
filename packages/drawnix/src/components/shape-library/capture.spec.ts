import {
  createGroup,
  getSelectedElements,
  PlaitBoard,
  Point,
  withHistory,
  withOptions,
  withSelection,
} from '@plait/core';
import { BasicShapes, createGeometryElement, withDraw } from '@plait/draw';
import { waitFor } from '@testing-library/react';
import { afterEach, assert, expect, it, vi } from 'vitest';
import { DrawnixTestingBoardFixture, setupDrawnixTestingBoard } from '../../../testing';
import { captureSelection, insertShape } from './board';
import { bounds, Part } from './library';

let fixture: DrawnixTestingBoardFixture;

afterEach(() => {
  fixture.destroy();
  vi.restoreAllMocks();
});

function geometry(kind: BasicShapes, start: Point, end: Point, fill = 'none') {
  return createGeometryElement(kind, [start, end], '', { fill });
}

it('captures overlapping shapes in paint order without reordering the selection', () => {
  const back = geometry(BasicShapes.rectangle, [-10, 0], [90, 80], '#ff0000');
  const other = geometry(BasicShapes.diamond, [0, 0], [50, 50]);
  const front = geometry(BasicShapes.ellipse, [60, 50], [10, 10], '#0000ff');
  const group = createGroup();
  back.groupId = group.id;
  front.groupId = group.id;
  fixture = setupDrawnixTestingBoard([withDraw], [back, other, front, group], {
    selectedElements: [back, front, group],
  });
  const { board } = fixture;
  // The fixture initially sorts the selection by board path.
  getSelectedElements(board).reverse();

  expect(captureSelection(board)).toEqual([
    ['rectangle', 0, 0, 100, 80, '#ff0000', '#333333', 2],
    ['ellipse', 20, 10, 50, 40, '#0000ff', '#333333', 2],
  ]);
  expect(getSelectedElements(board)).toEqual([group, front, back]);
});

it('removes subtraction noise at the minimum dimensions and stroke without clamping smaller shapes', () => {
  const dot = geometry(BasicShapes.rectangle, [10.1, 20.3], [10.2, 20.4]);
  dot.strokeWidth = 0.03 - 0.02;
  fixture = setupDrawnixTestingBoard([withDraw], [dot], { selectedElements: [dot] });
  expect(captureSelection(fixture.board)).toEqual([
    ['rectangle', 0, 0, 0.1, 0.1, 'none', '#333333', 0.01],
  ]);
  dot.points[1][0] = 10.199;
  expect(captureSelection(fixture.board)).toBeNull();
});

it('keeps fractional offsets and sizes inside the original outer bounds', () => {
  const offset = 100 + 1 / 1024;
  const shapes = [
    geometry(BasicShapes.rectangle, [0, 0], [100, 100]),
    geometry(BasicShapes.ellipse, [offset, offset], [2048, 2048]),
  ];
  fixture = setupDrawnixTestingBoard([withDraw], shapes, { selectedElements: shapes });
  const parts = captureSelection(fixture.board);
  assert.isNotNull(parts);
  expect(bounds(parts)).toEqual({ left: 0, top: 0, width: 2048, height: 2048 });
  expect(parts[1][1]).toBeCloseTo(offset, 8);
  shapes[1].points[1][0] = 2048.001;
  expect(captureSelection(fixture.board)).toBeNull();
});

it('preserves the aspect and stroke limits across repeated insertions at fractional zoom', async () => {
  fixture = setupDrawnixTestingBoard([withOptions, withHistory, withSelection, withDraw], [], {
    withRoughSVG: true,
  });
  const { board } = fixture;
  vi.spyOn(PlaitBoard.getBoardContainer(board), 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, 800, 600)
  );
  let parts: Part[] = [['rectangle', 0, 0, 160, 1.6, 'none', '#333333', 40]];
  for (const zoom of [1.5, 1.1, 2]) {
    board.viewport = { zoom, origination: [-70, 112] };
    insertShape(board, parts);
    const inserted = board.children[board.children.length - 1];
    await waitFor(() => expect(getSelectedElements(board)).toEqual([inserted]));
    const captured = captureSelection(board);
    assert.isNotNull(captured);
    const [, , , width, height, , , stroke] = captured[0];
    expect(width * zoom).toBeCloseTo(160, 7);
    expect(height * zoom).toBeCloseTo(1.6, 7);
    expect(stroke * zoom).toBeCloseTo(40, 7);
    parts = captured;
  }
});
