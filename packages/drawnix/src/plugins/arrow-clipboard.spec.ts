import {
  buildPlaitHtml,
  cacheSelectedElements,
  getClipboardFromHtml,
  getRectangleByElements,
  PlaitElement,
  setupTestingBoard,
  withOptions,
  WritableClipboardOperationType,
} from '@plait/core';
import {
  ArrowLineMarkerType,
  ArrowLineShape,
  BasicShapes,
  createArrowLineElement,
  createGeometryElementWithoutText,
  withDraw,
} from '@plait/draw';
import { assert, describe, expect, it, onTestFinished } from 'vitest';
import { getMarkerScale, setArrowEnd, setStrokeWidth } from '../transforms/line-style';
import { withArrowScale } from './with-arrow-scale';

const createBoard = (children: PlaitElement[] = []) => {
  const { board, destroy } = setupTestingBoard([withOptions, withDraw, withArrowScale], children, {
    withRoughSVG: true,
  });
  onTestFinished(destroy);
  return board;
};

const pasteBoundArrow = (scales?: { source: number; target: number }) => {
  const box = createGeometryElementWithoutText(BasicShapes.rectangle, [
    [10, 10],
    [50, 50],
  ]);
  const oval = createGeometryElementWithoutText(BasicShapes.ellipse, [
    [150, 10],
    [190, 50],
  ]);
  const line = createArrowLineElement(
    ArrowLineShape.straight,
    [
      [50, 30],
      [150, 30],
    ],
    { marker: ArrowLineMarkerType.arrow, boundId: box.id, connection: [1, 0.5] },
    { marker: ArrowLineMarkerType.openTriangle, boundId: oval.id, connection: [0, 0.5] }
  );
  const original = createBoard([box, oval, line]);
  const destination = createBoard();
  cacheSelectedElements(original, [line]);
  setStrokeWidth(original, 4);
  if (scales) {
    setArrowEnd(original, 'source', scales.source);
    setArrowEnd(original, 'target', scales.target);
  }
  const before = structuredClone(original.children);

  cacheSelectedElements(original, [...original.children]);
  const bounds = getRectangleByElements(original, original.children, false);
  const fragment = original.buildFragment(null, bounds, WritableClipboardOperationType.copy);
  assert.isNotNull(fragment);
  const html = buildPlaitHtml(fragment.type, fragment.elements);
  destination.insertFragment(
    getClipboardFromHtml(html),
    [300, 200],
    WritableClipboardOperationType.paste
  );

  expect(original.children).toStrictEqual(before);
  expect(destination.children).toHaveLength(3);
  const [newBox, newOval, pasted] = destination.children;
  expect(newBox.shape).toBe(BasicShapes.rectangle);
  expect(newOval.shape).toBe(BasicShapes.ellipse);
  expect(newBox.id).not.toBe(box.id);
  expect(newOval.id).not.toBe(oval.id);
  expect(pasted.id).not.toBe(line.id);
  expect(pasted.strokeWidth).toBe(4);
  expect(pasted.source).toStrictEqual({ ...before[2].source, boundId: newBox.id });
  expect(pasted.target).toStrictEqual({ ...before[2].target, boundId: newOval.id });
  return pasted;
};

describe('Copying bound arrows between boards', () => {
  it('preserves independent marker scales and line width when remapping both bindings', () => {
    const pasted = pasteBoundArrow({ source: 0.5, target: 2 });
    expect(pasted.source.markerScale).toBe(0.5);
    expect(pasted.target.markerScale).toBe(2);
  });

  it('keeps legacy handles unscaled without adding markerScale', () => {
    const pasted = pasteBoundArrow();
    for (const handle of [pasted.source, pasted.target]) {
      expect(handle).not.toHaveProperty('markerScale');
      expect(getMarkerScale(handle)).toBe(1);
    }
  });
});
