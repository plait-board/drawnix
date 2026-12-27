import {
  BoardTransforms,
  createGroup,
  getSelectedElements,
  getViewportOrigination,
  PlaitBoard,
  PlaitGroupElement,
  PlaitHistoryBoard,
  PlaitPointerType,
  Transforms,
} from '@plait/core';
import {
  BasicShapes,
  createGeometryElement,
  getFillByElement,
  getStrokeColorByElement,
  getStrokeWidthByElement,
  PlaitDrawElement,
} from '@plait/draw';
import { Node } from 'slate';
import { bounds, kinds, maxParts, Part, validParts } from './library';

const precision = 1e9;
const round = (value: number) => Math.round(value * precision) / precision;

export function captureSelection(board: PlaitBoard): Part[] | null {
  const selectedIds = new Set(
    getSelectedElements(board)
      .filter((element) => !PlaitGroupElement.isGroup(element))
      .map((element) => element.id)
  );
  if (!selectedIds.size || selectedIds.size > maxParts) return null;

  // The selection can be out of order after a layer change.
  const elements = board.children.filter((element) => selectedIds.has(element.id));
  if (elements.length !== selectedIds.size) return null;
  const parts: Part[] = [];
  for (const element of elements) {
    if (
      !PlaitDrawElement.isGeometry(element) ||
      element.angle ||
      (element.text && Node.string(element.text)) ||
      element.points?.length !== 2
    )
      return null;
    const kind = kinds.find((kind) => kind === element.shape);
    if (!kind) return null;
    const [[x1, y1], [x2, y2]] = element.points;
    parts.push([
      kind,
      Math.min(x1, x2),
      Math.min(y1, y2),
      Math.abs(x2 - x1),
      Math.abs(y2 - y1),
      getFillByElement(board, element),
      getStrokeColorByElement(board, element),
      getStrokeWidthByElement(element),
    ]);
  }
  const frame = bounds(parts);
  const right = round(frame.width);
  const bottom = round(frame.height);
  for (const part of parts) {
    // Rounding both the offset and length up must not extend the outer edge.
    part[3] = round(part[3]);
    part[4] = round(part[4]);
    part[1] = round(Math.min(part[1] - frame.left, right - part[3]));
    part[2] = round(Math.min(part[2] - frame.top, bottom - part[4]));
    part[7] = round(part[7]);
  }

  // Independent rounding can put a boundary ratio just outside the format limits.
  const { width, height } = bounds(parts);
  const size = Math.max(width, height);
  const minSide = size / 100;
  const maxStroke = size / 4;
  for (const part of parts) {
    if (width < minSide && minSide - (part[1] + part[3]) < 1 / precision)
      part[3] = minSide - part[1];
    if (height < minSide && minSide - (part[2] + part[4]) < 1 / precision)
      part[4] = minSide - part[2];
    if (part[7] > maxStroke && part[7] - maxStroke < 1 / precision) part[7] = maxStroke;
  }
  return validParts(parts) ? parts : null;
}

export function insertShape(board: PlaitBoard, parts: readonly Part[]) {
  if (PlaitBoard.isReadonly(board)) return;
  const rect = PlaitBoard.getBoardContainer(board).getBoundingClientRect();
  const zoom = board.viewport.zoom;
  const [x, y] = getViewportOrigination(board) ?? [0, 0];
  const { left, top, width, height } = bounds(parts);
  // Keep the same apparent size across zoom levels and fit small viewports.
  const scale =
    Math.min(160 / Math.max(width, height), rect.width / 2 / width, rect.height / 2 / height) /
    zoom;
  const dx = x + rect.width / 2 / zoom - (left + width / 2) * scale;
  const dy = y + rect.height / 2 / zoom - (top + height / 2) * scale;
  const group = parts.length > 1 ? createGroup() : null;
  const elements = parts.map(([kind, x, y, w, h, fill, strokeColor, weight]) => {
    const element = createGeometryElement(
      BasicShapes[kind],
      [
        [dx + x * scale, dy + y * scale],
        [dx + (x + w) * scale, dy + (y + h) * scale],
      ],
      '',
      { fill, strokeColor, strokeWidth: weight * scale }
    );
    if (group) element.groupId = group.id;
    return element;
  });

  BoardTransforms.updatePointerType(board, PlaitPointerType.selection);
  PlaitHistoryBoard.withNewBatch(board, () => {
    for (const element of elements) {
      Transforms.insertNode(board, element, [board.children.length]);
    }
    if (group) Transforms.insertNode(board, group, [board.children.length]);
  });
  Transforms.addSelectionWithTemporaryElements(board, elements);
}
