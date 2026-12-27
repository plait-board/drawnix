import { PropertyTransforms } from '@plait/common';
import { PlaitBoard, PlaitElement, PlaitHistoryBoard, Transforms } from '@plait/core';
import {
  ArrowLineHandle,
  ArrowLineMarkerType,
  getMemorizeKey,
  getSelectedArrowLineElements,
  getStrokeWidthByElement,
  PlaitDrawElement,
} from '@plait/draw';
import { MindElement, MindElementShape } from '@plait/mind';
import { Freehand } from '../plugins/freehand/type';

export type LineEnd = 'source' | 'target';

// Keep the optional scale on the handle so it travels with its marker and binding.
type ScaledHandle = ArrowLineHandle & { markerScale?: number };

export const supportsStrokeWidth = (element: PlaitElement) =>
  PlaitDrawElement.isLine(element) ||
  Freehand.isFreehand(element) ||
  // Underlined mind topics are drawn as part of the branch, which uses branchWidth.
  (MindElement.isMindElement(null, element) &&
    (!element.shape || element.shape === MindElementShape.roundRectangle)) ||
  (PlaitDrawElement.isShapeElement(element) &&
    !PlaitDrawElement.isText(element) &&
    !PlaitDrawElement.isImage(element));

export const setStrokeWidth = (board: PlaitBoard, width: number) => {
  PlaitHistoryBoard.withNewBatch(board, () => {
    PropertyTransforms.setStrokeWidth(board, width, {
      getMemorizeKey,
      match: (element) =>
        supportsStrokeWidth(element) && getStrokeWidthByElement(element) !== width,
    });
  });
};

export const getMarkerScale = ({ marker, markerScale }: ScaledHandle) =>
  marker !== ArrowLineMarkerType.none &&
  typeof markerScale === 'number' &&
  markerScale >= 0.5 &&
  markerScale <= 2
    ? markerScale
    : 1;

export const commonValue = <T>(values: T[]) =>
  values.every((value) => value === values[0]) ? values[0] : undefined;

export const getArrowEndState = (board: PlaitBoard, end: LineEnd) => {
  const handles = getSelectedArrowLineElements(board).map((line) => line[end]);
  return {
    marker: commonValue(handles.map((handle) => handle.marker)),
    scales: handles
      .filter((handle) => handle.marker !== ArrowLineMarkerType.none)
      .map(getMarkerScale),
  };
};

export const setArrowEnd = (
  board: PlaitBoard,
  end: LineEnd,
  change: ArrowLineMarkerType | number
) => {
  PlaitHistoryBoard.withNewBatch(board, () => {
    for (const line of getSelectedArrowLineElements(board)) {
      const handle: ScaledHandle = { ...line[end] };
      if (typeof change === 'number') {
        if (handle.marker === ArrowLineMarkerType.none || getMarkerScale(handle) === change) {
          continue;
        }
        if (change === 1) {
          delete handle.markerScale;
        } else {
          handle.markerScale = change;
        }
      } else {
        if (handle.marker === change) {
          continue;
        }
        handle.marker = change;
      }
      Transforms.setNode(board, { [end]: handle }, PlaitBoard.findPath(board, line));
    }
  });
};
