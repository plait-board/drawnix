import {
  PlaitElement,
  setupTestingBoard,
  toSvgData,
  Transforms,
  withHistory,
  withOptions,
} from '@plait/core';
import {
  ArrowLineMarkerType,
  ArrowLineShape,
  createArrowLineElement,
  PlaitArrowLine,
  withDraw,
} from '@plait/draw';
import { afterEach, describe, expect, it } from 'vitest';
import { setArrowEnd, setStrokeWidth } from '../transforms/line-style';
import { withArrowScale } from './with-arrow-scale';

const arrow = { marker: ArrowLineMarkerType.arrow };
const line = () =>
  createArrowLineElement(
    ArrowLineShape.straight,
    [
      [10, 20],
      [110, 20],
    ],
    arrow,
    arrow
  );
const fixtures: ReturnType<typeof setupTestingBoard>[] = [];
afterEach(() => {
  for (const fixture of fixtures.splice(0)) {
    fixture.destroy();
  }
});

const mount = (element: PlaitArrowLine, ...shapes: PlaitElement[]) => {
  const fixture = setupTestingBoard(
    [withOptions, withHistory, withDraw, withArrowScale],
    [element, ...shapes],
    {
      selectedElements: [element],
      withRoughSVG: true,
    }
  );
  fixtures.push(fixture);
  const { board } = fixture;
  const context = {
    board,
    element,
    parent: board,
    selected: false,
    hasThemeChanged: false,
    index: 0,
  };
  const Component = board.drawElement(context);
  const component = new Component();
  component.context = context;
  component.initialize();
  const update = () => {
    component.context = { ...context, element: board.children[0] };
  };
  const group = component.getElementG();
  const markers = () => Array.from(group.querySelectorAll('mask + g > g'));
  return { board, group, markers, update };
};

describe('Arrow scaling on a Plait board', () => {
  it('anchors both native tips on redraw, preserves the shaft and resets to the original SVG', () => {
    const { board, group, markers, update } = mount(line());
    const shaft = group.querySelector('[mask] path')?.getAttribute('d');
    const originalBounds = board.getRectangle(board.children[0]);
    expect(originalBounds).toEqual({ x: 10, y: 20, width: 100, height: 0 });
    const original = markers().map((marker) => marker.outerHTML);
    expect(markers()).toHaveLength(2);
    expect(markers().every((marker) => !marker.hasAttribute('transform'))).toBe(true);

    setArrowEnd(board, 'target', 2);
    setArrowEnd(board, 'source', 0.5);
    update();
    expect(markers()[0].getAttribute('transform')).toBe(
      'translate(9 20) scale(0.5) translate(-9 -20)'
    );
    expect(markers()[1].getAttribute('transform')).toBe(
      'translate(111 20) scale(2) translate(-111 -20)'
    );
    expect(group.querySelector('[mask] path')?.getAttribute('d')).toBe(shaft);
    expect(group.querySelector('[mask] path')?.getAttribute('stroke-width')).toBe('2');

    Transforms.setViewport(board, { ...board.viewport, zoom: 2 });
    setStrokeWidth(board, 4);
    update();
    expect(markers()[1].getAttribute('transform')).toBe(
      'translate(112 20) scale(2) translate(-112 -20)'
    );
    setStrokeWidth(board, 2);
    setArrowEnd(board, 'source', 1);
    setArrowEnd(board, 'target', 1);
    update();
    expect(markers().map((marker) => marker.outerHTML)).toEqual(original);
    expect(board.children[0].target).toEqual(arrow);
    expect(board.getRectangle(board.children[0])).toEqual(originalBounds);
  });

  it('retains a single scaled head through history, JSON reload and SVG export', async () => {
    const element = line();
    element.source = { marker: ArrowLineMarkerType.none };
    const { board, update, markers } = mount(element);
    setArrowEnd(board, 'target', 1.5);
    board.undo();
    update();
    expect(markers()[0].hasAttribute('transform')).toBe(false);
    board.redo();
    update();
    expect(markers()).toHaveLength(1);
    const restored = mount(JSON.parse(JSON.stringify(board.children[0])));
    const svg = await toSvgData(restored.board, { padding: 0 });
    const root = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement;
    expect(Number(root.getAttribute('width'))).toBeCloseTo(102.5);
    expect(Number(root.getAttribute('height'))).toBeCloseTo(19.75);
    expect(root.querySelector('mask + g > g')?.getAttribute('transform')).toBe(
      'translate(111 20) scale(1.5) translate(-111 -20)'
    );
  });

  it.each([
    { width: 1, source: 0.5, target: 2, end: [110, 20], padding: 0 },
    { width: 6, source: 2, target: 0.5, end: [10, 120], padding: 1 },
    { width: 6, source: 0.5, target: 1, end: [110, 20], padding: 0 },
    { width: 4, source: 1.5, target: 2, end: [90, 80], padding: 0 },
  ])(
    'fits both painted paths at $width px with padding $padding',
    async ({ width, source, target, end, padding }) => {
      const element = line();
      element.strokeWidth = width;
      element.points = [
        [10, 20],
        [end[0], end[1]],
      ];
      const { board, update } = mount(element);
      setArrowEnd(board, 'source', source);
      setArrowEnd(board, 'target', target);
      update();
      const svg = await toSvgData(board, { padding });
      const root = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement;
      const paths = root.querySelectorAll('mask + g > g > path');
      expect(paths).toHaveLength(2);

      // Measure Plait's actual polygon vertices, including the round stroke at each join.
      const xs: number[] = [];
      const ys: number[] = [];
      paths.forEach((path, index) => {
        const scale = [source, target][index];
        const radius = (Number(path.getAttribute('stroke-width')) * scale) / 2;
        const vertices = path
          .getAttribute('d')!
          .split(/[MLZ]/)
          .filter((part) => part.trim())
          .map((pair) => pair.trim().split(/\s+/).map(Number));
        const [x, y] = vertices[1];
        const transform = path.parentElement!.getAttribute('transform');
        expect(transform).toBe(
          scale === 1 ? null : `translate(${x} ${y}) scale(${scale}) translate(${-x} ${-y})`
        );
        for (const [vx, vy] of vertices) {
          const px = x + (vx - x) * scale;
          const py = y + (vy - y) * scale;
          xs.push(px - radius, px + radius);
          ys.push(py - radius, py + radius);
        }
      });
      const [left, top, w, h] = root.getAttribute('viewBox')!.split(',').map(Number);
      expect(left).toBeCloseTo(Math.min(...xs) - padding);
      expect(top).toBeCloseTo(Math.min(...ys) - padding);
      expect(left + w).toBeCloseTo(Math.max(...xs) + padding);
      expect(top + h).toBeCloseTo(Math.max(...ys) + padding);
      expect(Number(root.getAttribute('width'))).toBeCloseTo(w - 2 * padding);
      expect(Number(root.getAttribute('height'))).toBeCloseTo(h - 2 * padding);
    }
  );

  it('follows a bound shape even when the connector itself is unchanged', () => {
    const element = line();
    element.source = { ...arrow, boundId: 'box', connection: [1, 0.5] };
    element.target = { marker: ArrowLineMarkerType.none };
    const { board, update, markers } = mount(element, {
      id: 'box',
      type: 'geometry',
      shape: 'rectangle',
      points: [
        [0, 0],
        [40, 40],
      ],
    });
    setArrowEnd(board, 'source', 2);
    update();
    expect(markers()[0].getAttribute('transform')).toBe(
      'translate(41 20) scale(2) translate(-41 -20)'
    );
    Transforms.setNode(
      board,
      {
        points: [
          [0, 0],
          [60, 40],
        ],
      },
      [1]
    );
    update();
    expect(markers()[0].getAttribute('transform')).toBe(
      'translate(61 20) scale(2) translate(-61 -20)'
    );
    expect(board.children[0].points).toEqual(element.points);
  });

  it.each([ArrowLineShape.elbow, ArrowLineShape.curve])(
    'redraws a %s after moving the endpoint',
    (shape) => {
      const element = createArrowLineElement(
        shape,
        [
          [0, 0],
          [120, 80],
        ],
        arrow,
        arrow
      );
      const { board, markers, update } = mount(element);
      setArrowEnd(board, 'source', 1.5);
      update();
      const before = markers()[0].getAttribute('transform');
      expect(before).toContain('scale(1.5)');
      Transforms.setNode(
        board,
        {
          points: [
            [20, 10],
            [120, 80],
          ],
        },
        [0]
      );
      update();
      expect(markers()[0].getAttribute('transform')).not.toBe(before);
      expect(markers()[1].hasAttribute('transform')).toBe(false);
    }
  );
});
