import { getExtendPoint } from '@plait/common';
import {
  arrowPoints,
  getRectangleByAngle,
  PlaitBoard,
  Point,
  RectangleClient,
  rotatePoints,
} from '@plait/core';
import {
  ArrowLineComponent,
  ArrowLineMarkerType,
  drawArrowLine,
  getArrowLinePoints,
  getStrokeWidthByElement,
  PlaitArrowLine,
  PlaitDrawElement,
} from '@plait/draw';
import { getMarkerScale } from '../transforms/line-style';

const getMarkers = (board: PlaitBoard, line: PlaitArrowLine) => {
  const source = getMarkerScale(line.source);
  const target = getMarkerScale(line.target);
  if (source === 1 && target === 1) {
    return [];
  }

  const routed = getArrowLinePoints(board, line);
  if (!routed.length) {
    return [];
  }
  const points: Point[] =
    routed.length === 1 ? [routed[0], [routed[0][0] + 0.1, routed[0][1]]] : routed;
  const last = points.length - 1;
  const width: number = getStrokeWidthByElement(line);
  const markers = [];
  for (const end of ['source', 'target'] as const) {
    const type = line[end].marker;
    if (type === ArrowLineMarkerType.none) {
      continue;
    }
    const isSource = end === 'source';
    const scale = isSource ? source : target;
    const point = points[isSource ? 0 : last];
    const adjacent = points[isSource ? 1 : last - 1];
    // Match drawArrowLineArrow's native length and half-stroke tip extension.
    const start = getExtendPoint(point, adjacent, 20 + (width * width) / 3);
    const tip =
      type === ArrowLineMarkerType.arrow || type === ArrowLineMarkerType.openTriangle
        ? getExtendPoint(point, start, -width / 2)
        : point;
    markers.push({ type, isSource, tip, start, scale, width });
  }
  return markers;
};

type Marker = ReturnType<typeof getMarkers>[number];

const getMarkerBounds = ({ type, isSource, tip, start, scale, width }: Marker) => {
  const base: Point = [tip[0] + (start[0] - tip[0]) * scale, tip[1] + (start[1] - tip[1]) * scale];
  const stroke = width * scale;
  if (type === ArrowLineMarkerType.singleSlash) {
    const center = RectangleClient.getCenterPointByPoints([base, tip]);
    const angle = isSource ? (2 * Math.PI) / 3 : Math.PI / 3;
    const ends = rotatePoints([base, tip], center, angle);
    return RectangleClient.inflate(RectangleClient.getRectangleByPoints(ends), stroke);
  }

  const oneSided =
    type === ArrowLineMarkerType.oneSideUp || type === ArrowLineMarkerType.oneSideDown;
  const sharp = type === ArrowLineMarkerType.sharpArrow;
  const angle = sharp ? 20 : oneSided || type === ArrowLineMarkerType.openTriangle ? 40 : 30;
  const { pointLeft, pointRight } = arrowPoints(base, tip, angle);
  const vertices = oneSided
    ? [tip, (type === ArrowLineMarkerType.oneSideUp) === isSource ? pointLeft : pointRight]
    : [tip, pointLeft, pointRight];
  // Standard arrows have round joins. Imported triangles have mitered corners.
  const join = type === ArrowLineMarkerType.arrow || oneSided ? 1 : sharp ? 4 : 2;
  return RectangleClient.inflate(RectangleClient.getRectangleByPoints(vertices), stroke * join);
};

class ScaledArrowLineComponent extends ArrowLineComponent {
  override initializeGenerator() {
    super.initializeGenerator();
    this.shapeGenerator.draw = (line) => {
      const group = drawArrowLine(this.board, line);
      const placements = getMarkers(this.board, line);
      if (!placements.length) {
        return group;
      }
      // Plait appends visible markers in source/target order after the shaft and mask.
      const markers = group.querySelector('mask + g');
      for (const {
        isSource,
        tip: [x, y],
        scale,
      } of placements) {
        if (scale === 1) {
          continue;
        }
        const marker = isSource ? markers?.firstElementChild : markers?.lastElementChild;
        marker?.setAttribute(
          'transform',
          `translate(${x} ${y}) scale(${scale}) translate(${-x} ${-y})`
        );
      }
      return group;
    };
  }
}

export const withArrowScale = (board: PlaitBoard) => {
  const { drawElement, getRectangle } = board;
  board.drawElement = (context) =>
    PlaitDrawElement.isArrowLine(context.element) ? ScaledArrowLineComponent : drawElement(context);

  board.getRectangle = (element) => {
    const rectangle = getRectangle(element);
    if (rectangle && PlaitDrawElement.isArrowLine(element)) {
      const markers = getMarkers(board, element);
      if (markers.length) {
        const bounds = RectangleClient.getBoundingRectangle([
          rectangle,
          ...markers.map(getMarkerBounds),
        ]);
        if (!element.angle) {
          return bounds;
        }
        // Plait exports a single angle in local axes, but the SVG contains the rotated line.
        // Keep the drawing pivot fixed and allow for export rotating it about the raw points.
        const center = RectangleClient.getCenterPoint(bounds);
        const exportCenter = rotatePoints(
          center,
          RectangleClient.getCenterPointByPoints(element.points),
          element.angle
        );
        const shift = Math.hypot(exportCenter[0] - center[0], exportCenter[1] - center[1]);
        const rotated = getRectangleByAngle(bounds, element.angle);
        return RectangleClient.inflate(
          RectangleClient.getBoundingRectangle([bounds, rotated]),
          2 * shift
        );
      }
    }
    return rectangle;
  };
  return board;
};
