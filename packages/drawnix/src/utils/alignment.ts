import { AlignTransform } from '@plait/common';
import {
  BOARD_TO_SELECTED_ELEMENT,
  cacheSelectedElements,
  getElementsInGroup,
  getHighestSelectedElements,
  getSelectedElements,
  PlaitBoard,
  PlaitGroupElement,
  PlaitHistoryBoard,
  PlaitNode,
} from '@plait/core';

export type AlignmentAction = keyof typeof AlignTransform;

const getAlignmentElements = (board: PlaitBoard) =>
  getHighestSelectedElements(board).filter((element) => {
    if (PlaitGroupElement.isGroup(element)) {
      const members = getElementsInGroup(board, element, true, false);
      return members.length > 0 && members.every((member) => member.points?.length);
    }
    // Only independently positioned objects participate. In particular, bound
    // connectors follow their shapes instead of changing the alignment bounds.
    return board.children.includes(element) && board.isAlign(element) && element.points?.length;
  });

export const getAlignmentState = (board: PlaitBoard) => {
  const elements = getAlignmentElements(board);
  const canAlign =
    !PlaitBoard.isReadonly(board) && !PlaitBoard.hasBeenTextEditing(board) && elements.length >= 2;
  const hasGroup = elements.some(PlaitGroupElement.isGroup);
  return {
    canAlign,
    // Plait 0.94's distribution transforms require points on each target;
    // groups only have member points. Do not pass a group to those APIs.
    canDistribute: canAlign && elements.length >= 3 && !hasGroup,
    hasGroup,
  };
};

export const alignSelection = (board: PlaitBoard, action: AlignmentAction) => {
  const state = getAlignmentState(board);
  const isDistribution = action === 'distributeHorizontal' || action === 'distributeVertical';
  if (isDistribution ? !state.canDistribute : !state.canAlign) {
    return;
  }

  const selectedPaths = getSelectedElements(board).map((element) =>
    PlaitBoard.findPath(board, element)
  );
  const elements = getAlignmentElements(board).flatMap((element) =>
    PlaitGroupElement.isGroup(element) ? getElementsInGroup(board, element, true, false) : [element]
  );
  cacheSelectedElements(board, elements);
  try {
    PlaitHistoryBoard.withNewBatch(board, () => AlignTransform[action](board));
  } finally {
    // Keep the original selection order. Newly replaced nodes do not receive
    // their DOM path maps until rendering, so cacheSelectedElements cannot sort
    // them here. Restore them directly, including any selected connectors.
    BOARD_TO_SELECTED_ELEMENT.set(
      board,
      selectedPaths.map((path) => PlaitNode.get(board, path))
    );
  }
};
