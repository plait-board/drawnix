import { StrokeStyle } from '@plait/common';
import {
  createGroup,
  getSelectedElements,
  PlaitElement,
  Point,
  setupTestingBoard,
  Transforms,
  withHistory,
  withOptions,
} from '@plait/core';
import {
  ArrowLineMarkerType,
  ArrowLineShape,
  BasicShapes,
  createArrowLineElement,
  createGeometryElement,
  createVectorLineElement,
  FlowchartSymbols,
  getStrokeWidthByElement,
  PlaitImage,
  VectorLineShape,
  withDraw,
} from '@plait/draw';
import { createMindElement, MindElementShape, PlaitMind, withMind } from '@plait/mind';
import { describe, expect, it, onTestFinished } from 'vitest';
import { FreehandShape } from '../plugins/freehand/type';
import { createFreehandElement } from '../plugins/freehand/utils';
import { withFreehand } from '../plugins/freehand/with-freehand';
import { commonValue, setStrokeWidth, supportsStrokeWidth } from './line-style';

const points: [Point, Point] = [
  [0, 0],
  [80, 40],
];
const none = { marker: ArrowLineMarkerType.none };
const line = () => createArrowLineElement(ArrowLineShape.straight, points, none, none);
const vector = () => ({
  ...createVectorLineElement(VectorLineShape.straight, points, { strokeColor: '#234567' }),
  strokeStyle: StrokeStyle.dashed,
});
const geometry = () => createGeometryElement(FlowchartSymbols.or, points, '', { fill: '#ffcc00' });
const pen = () =>
  createFreehandElement(
    FreehandShape.feltTipPen,
    [
      [0, 0],
      [40, 30],
      [80, 20],
    ],
    {
      strokeColor: '#654321',
      strokeWidth: 3.25,
    }
  );
const mind = (): PlaitMind => ({
  ...createMindElement('Root', { branchWidth: 6 }),
  type: 'mind',
  points: [[0, 0]],
});
const image = (): PlaitImage => ({
  id: 'image',
  type: 'image',
  points,
  angle: 0,
  url: 'photo.png',
});
const text = () => createGeometryElement(BasicShapes.text, points, 'Caption');

const select = (elements: PlaitElement[], selectedElements = elements) => {
  const { board, destroy } = setupTestingBoard(
    [withOptions, withHistory, withMind, withDraw, withFreehand],
    elements,
    {
      selectedElements,
      withRoughSVG: true,
    }
  );
  onTestFinished(destroy);
  return board;
};

describe('Stroke width selection', () => {
  it('undoes a mixed selection separately from the preceding edit to a group member', () => {
    const group = createGroup();
    const member = (strokeWidth: number) => ({ ...geometry(), groupId: group.id, strokeWidth });
    const changed = [member(2.4), line(), vector(), pen(), mind()];
    const unchanged = [group, image(), text()];
    const elements = [member(1.6), ...changed, ...unchanged];
    const board = select(elements);
    const selectionWidth = () =>
      commonValue(
        getSelectedElements(board).filter(supportsStrokeWidth).map(getStrokeWidthByElement)
      );

    Transforms.setNode(board, { strokeWidth: 4 }, [0]);
    const previous = [...board.children];
    expect(selectionWidth()).toBeUndefined();
    setStrokeWidth(board, 4);

    expect(selectionWidth()).toBe(4);
    expect(board.children).toStrictEqual([
      previous[0],
      ...changed.map((element) => ({ ...element, strokeWidth: 4 })),
      ...unchanged,
    ]);
    expect(board.history.undos.map((batch) => batch.length)).toEqual([1, changed.length]);
    board.undo();
    expect(board.children).toStrictEqual(previous);
    board.undo();
    expect(board.children).toStrictEqual(elements);
  });

  it.each([line(), vector(), geometry(), pen()])(
    'redraws a single $type on change and undo',
    (element) => {
      const board = select([element]);
      const context = {
        board,
        element,
        parent: board,
        index: 0,
        selected: true,
        hasThemeChanged: false,
      };
      const Component = board.drawElement(context);
      const component = new Component();
      component.context = context;
      component.initialize();
      const group = component.getElementG();
      const width = () =>
        group.querySelector('[stroke-width]:not([stroke-width="0"])')?.getAttribute('stroke-width');
      const originalWidth = element.type === 'freehand' ? '3.25' : '2';
      expect(width()).toBe(originalWidth);

      setStrokeWidth(board, 4);
      expect(board.children[0]).toStrictEqual({ ...element, strokeWidth: 4 });
      component.context = { ...context, element: board.children[0] };
      expect(width()).toBe('4');

      board.undo();
      component.context = { ...context, element: board.children[0] };
      expect(width()).toBe(originalWidth);
      component.destroy();
    }
  );

  it.each([image(), text()])(
    'leaves a single $type untouched without recording history',
    (element) => {
      const board = select([element]);
      expect(supportsStrokeWidth(element)).toBe(false);
      setStrokeWidth(board, 4);
      expect(board.children[0]).not.toHaveProperty('strokeWidth');
      expect(board.history.undos).toHaveLength(0);
    }
  );

  it.each([
    { shape: MindElementShape.roundRectangle, supported: true },
    { shape: MindElementShape.underline, supported: false },
  ])('respects the border of a single $shape mind topic', ({ shape, supported }) => {
    const root = mind();
    const child = createMindElement('Child', { shape, branchWidth: 1 });
    root.children = [child];
    const board = select([root], [child]);

    expect(supportsStrokeWidth(child)).toBe(supported);
    setStrokeWidth(board, 4);
    const expected = supported ? { ...child, strokeWidth: 4 } : child;
    expect(board.children).toStrictEqual([{ ...root, children: [expected] }]);
    expect(board.history.undos).toHaveLength(supported ? 1 : 0);
  });
});
