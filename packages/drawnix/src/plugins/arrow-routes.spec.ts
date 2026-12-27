import {
  PlaitBoard,
  PlaitElement,
  Point,
  setDragging,
  setupTestingBoard,
  toSvgData,
  withOptions,
} from '@plait/core';
import {
  ArrowLineMarkerType,
  ArrowLineShape,
  createArrowLineElement,
  drawArrowLine,
  DrawTransforms,
  getArrowLinePoints,
  PlaitArrowLine,
  withDraw,
} from '@plait/draw';
import { describe, expect, it, onTestFinished } from 'vitest';
import { withArrowScale } from './with-arrow-scale';

const source = { marker: ArrowLineMarkerType.arrow, markerScale: 0.5 };
const target = { marker: ArrowLineMarkerType.arrow, markerScale: 2 };

const connector = (shape: ArrowLineShape, from: Point, to: Point) =>
  createArrowLineElement(shape, [from, to], source, target);

function arrowVertices(marker: Element, scale: number) {
  const vertices = marker
    .querySelector('path')!
    .getAttribute('d')!
    .split(/[MLZ]/)
    .filter((part) => part.trim())
    .map((pair) => pair.trim().split(/\s+/).map(Number));
  const [x, y] = vertices[1];
  expect(marker.getAttribute('transform')).toBe(
    `translate(${x} ${y}) scale(${scale}) translate(${-x} ${-y})`
  );
  return vertices;
}

function expectTip(marker: Element, end: Point, adjacent: Point, scale: number) {
  const path = marker.querySelector('path')!;
  // The second vertex of Plait's arrow extends half a stroke along the outgoing tangent.
  const [x, y] = arrowVertices(marker, scale)[1];
  const dx = end[0] - adjacent[0];
  const dy = end[1] - adjacent[1];
  const offset = Number(path.getAttribute('stroke-width')) / 2 / Math.hypot(dx, dy);
  expect(x).toBeCloseTo(end[0] + offset * dx, 8);
  expect(y).toBeCloseTo(end[1] + offset * dy, 8);
}

function mount(element: PlaitArrowLine, ...shapes: PlaitElement[]) {
  const { board, destroy } = setupTestingBoard(
    [withOptions, withDraw, withArrowScale],
    [element, ...shapes],
    { withRoughSVG: true }
  );
  onTestFinished(destroy);
  // Keep RoughJS curve paths reproducible across native and scaled draws.
  PlaitBoard.getRoughSVG(board).getDefaultOptions().seed = 42;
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
  const group = component.getElementG();

  function checkRoute() {
    const line = board.children[0] as PlaitArrowLine;
    const points = getArrowLinePoints(board, line);
    const last = points.length - 1;
    const markers = Array.from(group.querySelectorAll('mask + g > g'));
    expect(markers).toHaveLength(2);
    expectTip(markers[0], points[0], points[1], source.markerScale);
    expectTip(markers[1], points[last], points[last - 1], target.markerScale);
    expect(group.hasAttribute('transform')).toBe(false);
    expect(Array.from(group.querySelectorAll('[transform]'))).toEqual(markers);

    const native = drawArrowLine(board, line);
    for (const selector of ['[mask]', 'mask']) {
      expect(group.querySelector(selector)!.innerHTML).toBe(
        native.querySelector(selector)!.innerHTML
      );
    }
    return points;
  }

  const dragTarget = (point: Point) => {
    setDragging(board, true);
    DrawTransforms.resizeArrowLine(board, { points: [element.points[0], point] }, [0]);
    component.context = { ...context, element: board.children[0] };
    const points = checkRoute();
    setDragging(board, false);
    return points;
  };
  return { board, checkRoute, dragTarget };
}

describe('Arrow scaling on routed connectors', () => {
  it.each([ArrowLineShape.elbow, ArrowLineShape.curve])(
    'anchors both tips to the routed %s with a bound source',
    (shape) => {
      const line = connector(shape, [60, 40], [230, 160]);
      line.source = { ...source, boundId: 'box', connection: [1, 0.5] };
      const { checkRoute } = mount(line, {
        id: 'box',
        type: 'geometry',
        shape: 'rectangle',
        points: [
          [0, 0],
          [60, 80],
        ],
      });
      const points = checkRoute();
      expect(points[0]).toEqual([62, 40]);
      expect(points.length).toBeGreaterThan(line.points.length);
    }
  );

  it.each([ArrowLineShape.elbow, ArrowLineShape.curve])(
    'uses both end tangents of a reversed multi-segment %s',
    (shape) => {
      const line = connector(shape, [250, 140], [10, 20]);
      line.points.splice(1, 0, [170, 40], [170, 115]);
      line.strokeWidth = 4;
      const { checkRoute } = mount(line);
      const points = checkRoute();
      expect(points[1]).not.toEqual(line.points[1]);
      expect(points[points.length - 2]).not.toEqual(line.points[2]);
    }
  );

  it('turns the tip at the fixed end while dragging the opposite elbow handle', () => {
    const line = connector(ArrowLineShape.elbow, [30, 40], [250, 100]);
    const { checkRoute, dragTarget } = mount(line);
    const before = checkRoute();
    expect(before[1][1]).toBe(40);
    const after = dragTarget([80, 260]);
    expect(after[1][0]).toBe(30);
    expect(after[after.length - 1]).toEqual([80, 260]);
  });

  it.each([
    { shape: ArrowLineShape.elbow, degrees: 89 },
    { shape: ArrowLineShape.curve, degrees: -89 },
  ])('keeps both painted heads inside a rotated $shape export', async ({ shape, degrees }) => {
    const line = connector(shape, [32, 83], [360, 159]);
    // Asymmetric bends separate Plait's export pivot from the rendered bounds center.
    line.points.splice(1, 0, [134, -95], [134, 122]);
    line.angle = (degrees * Math.PI) / 180;
    line.source = { ...target };
    line.strokeWidth = 6;
    const { board } = mount(line);
    const svg = await toSvgData(board, { padding: 0 });
    const root = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement;
    const [left, top, width, height] = root.getAttribute('viewBox')!.split(',').map(Number);
    const group = root.querySelector('[mask]')!.parentElement!;
    const matrix = group.getAttribute('transform')!;
    expect(matrix).toMatch(/^matrix\(/);
    const [a, b, c, d, e, f] = matrix.slice(7, -1).split(',').map(Number);
    const markers = group.querySelectorAll('mask + g > g');
    expect(markers).toHaveLength(2);
    const scale = 2;
    for (const marker of markers) {
      const vertices = arrowVertices(marker, scale);
      const [tx, ty] = vertices[1];
      const strokeWidth = Number(marker.querySelector('path')!.getAttribute('stroke-width'));
      expect(strokeWidth).toBe(6);
      const radius = (strokeWidth * scale) / 2;
      for (const [vx, vy] of vertices) {
        const x = tx + scale * (vx - tx);
        const y = ty + scale * (vy - ty);
        const px = a * x + c * y + e;
        const py = b * x + d * y + f;
        expect(
          Math.min(px - left, left + width - px, py - top, top + height - py)
        ).toBeGreaterThanOrEqual(radius - 1e-7);
      }
    }
  });
});
