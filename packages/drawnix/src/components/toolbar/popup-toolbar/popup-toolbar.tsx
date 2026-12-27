import Stack from '../../stack';
import { FontColorIcon } from '../../icons';
import {
  ATTACHED_ELEMENT_CLASS_NAME,
  getRectangleByElements,
  getSelectedElements,
  isDragging,
  isMovingElements,
  isSelectionMoving,
  PlaitBoard,
  PlaitElement,
  RectangleClient,
  toHostPointFromViewBoxPoint,
  toScreenPointFromHostPoint,
} from '@plait/core';
import { useEffect, useRef, useState } from 'react';
import { useBoard } from '@plait-board/react-board';
import { autoUpdate, flip, offset, shift, useFloating } from '@floating-ui/react';
import { Island } from '../../island';
import classNames from 'classnames';
import { useI18n } from '../../../i18n';
import { getStrokeColorByElement as getStrokeColorByMindElement, MindElement } from '@plait/mind';
import './popup-toolbar.scss';
import {
  ArrowLineHandle,
  getStrokeColorByElement as getStrokeColorByDrawElement,
  getStrokeStyleByElement,
  isClosedCustomGeometry,
  isClosedDrawElement,
  isDrawElementsIncludeText,
  PlaitDrawElement,
} from '@plait/draw';
import { CustomText, StrokeStyle } from '@plait/common';
import { getTextMarksByElement } from '@plait/text-plugins';
import { PopupFontColorButton } from './font-color-button';
import { observeTextBounds } from './observe-text-bounds';
import { PopupTextAlignment } from './text-alignment';
import { PopupFontSizeControl } from './font-size-control';
import { PopupStrokeButton } from './stroke-button';
import { PopupFillButton } from './fill-button';
import { isWhite, removeHexAlpha } from '../../../utils/color';
import { NO_COLOR } from '../../../constants/color';
import { Freehand } from '../../../plugins/freehand/type';
import { PopupLinkButton } from './link-button';
import { ArrowMarkButton } from './arrow-mark-button';
import { MoreOptionsButton } from './more-options-button';

export const popupToolbarPlacement = {
  placement: 'right-start' as const,
  middleware: [
    offset(32),
    // Pick a free side first. A wide heading can require a horizontal shift on either vertical side.
    flip({ padding: 4, crossAxis: false, fallbackPlacements: ['left-start', 'bottom', 'top'] }),
    shift({ padding: 4, crossAxis: true }),
  ],
};

export const PopupToolbar = () => {
  const board = useBoard();
  const { t } = useI18n();
  const selectedElements = getSelectedElements(board);
  const [movingOrDragging, setMovingOrDragging] = useState(false);
  const movingOrDraggingRef = useRef(movingOrDragging);
  const hasImage = selectedElements.some(PlaitDrawElement.isImage);
  const open = selectedElements.length > 0 && !isSelectionMoving(board);
  const { viewport, selection, children } = board;
  const { refs, floatingStyles, update } = useFloating({
    ...popupToolbarPlacement,
    whileElementsMounted: autoUpdate,
  });
  let state: {
    fill: string | undefined;
    strokeColor?: string;
    strokeStyle?: StrokeStyle;
    hasFill?: boolean;
    hasText?: boolean;
    fontColor?: string;
    hasFontColor?: boolean;
    hasStroke?: boolean;
    hasStrokeStyle?: boolean;
    marks?: Omit<CustomText, 'text'>;
    // Line state
    isLine?: boolean;
    source?: ArrowLineHandle;
    target?: ArrowLineHandle;
  } = {
    fill: 'red',
  };
  if (open && !movingOrDragging && !hasImage) {
    const hasFill =
      selectedElements.some((value) => hasFillProperty(board, value)) &&
      !PlaitBoard.hasBeenTextEditing(board);
    const hasText = selectedElements.some((value) => hasTextProperty(board, value));
    const hasStroke =
      selectedElements.some((value) => hasStrokeProperty(board, value)) &&
      !PlaitBoard.hasBeenTextEditing(board);
    const hasStrokeStyle =
      selectedElements.some((value) => hasStrokeStyleProperty(board, value)) &&
      !PlaitBoard.hasBeenTextEditing(board);
    const isLine = selectedElements.every((value) => PlaitDrawElement.isArrowLine(value));
    state = {
      ...getElementState(board),
      hasFill,
      hasFontColor: hasText,
      hasStroke,
      hasStrokeStyle,
      hasText,
      isLine,
    };
  }
  const { setPositionReference } = refs;
  // Keep a single reference. Replacing it for every text measurement makes
  // Floating UI reattach its ResizeObserver during layout in WebKit.
  useEffect(() => {
    setPositionReference({
      getBoundingClientRect() {
        const elements = getSelectedElements(board);
        if (!elements.length) return new DOMRect();
        const rectangle = getRectangleByElements(board, elements, false);
        const [start, end] = RectangleClient.getPoints(rectangle);
        const hostStart = toHostPointFromViewBoxPoint(board, start);
        const hostEnd = toHostPointFromViewBoxPoint(board, end);
        const [x, y] = toScreenPointFromHostPoint(board, hostStart);
        return new DOMRect(x, y, hostEnd[0] - hostStart[0], hostEnd[1] - hostStart[1]);
      },
    });
  }, [board, setPositionReference]);

  useEffect(() => {
    if (!open || movingOrDragging) return;
    update();
    return observeTextBounds(getSelectedElements(board), update);
  }, [board, open, viewport, selection, children, movingOrDragging, update]);

  useEffect(() => {
    movingOrDraggingRef.current = movingOrDragging;
  }, [movingOrDragging]);

  useEffect(() => {
    const { pointerUp, pointerMove } = board;

    board.pointerMove = (event: PointerEvent) => {
      if ((isMovingElements(board) || isDragging(board)) && !movingOrDraggingRef.current) {
        setMovingOrDragging(true);
      }
      pointerMove(event);
    };

    board.pointerUp = (event: PointerEvent) => {
      if (movingOrDraggingRef.current && (isMovingElements(board) || isDragging(board))) {
        setMovingOrDragging(false);
      }
      pointerUp(event);
    };

    return () => {
      board.pointerUp = pointerUp;
      board.pointerMove = pointerMove;
    };
  }, [board]);

  return (
    <>
      {open && !movingOrDragging && (
        <Island
          padding={1}
          className={classNames('popup-toolbar', ATTACHED_ELEMENT_CLASS_NAME)}
          ref={refs.setFloating}
          style={floatingStyles}
        >
          <Stack.Row gap={1}>
            {state.hasText && (
              <PopupFontSizeControl
                board={board}
                key={'font-size'}
                currentFontSize={getFontSizeFromMarks(state.marks)}
                title={t('popupToolbar.fontSize')}
              />
            )}
            {state.hasFontColor && (
              <PopupFontColorButton
                board={board}
                key={0}
                currentColor={state.marks?.color}
                title={t('popupToolbar.fontColor')}
                fontColorIcon={<FontColorIcon currentColor={state.marks?.color} />}
              ></PopupFontColorButton>
            )}
            {state.hasText && <PopupTextAlignment board={board} elements={selectedElements} />}
            {state.hasStroke && (
              <PopupStrokeButton
                board={board}
                key={1}
                currentColor={state.strokeColor}
                currentStyle={state.strokeStyle}
                title={t('popupToolbar.stroke')}
                hasStrokeStyle={state.hasStrokeStyle || false}
              >
                <label
                  className={classNames('stroke-label', 'color-label')}
                  style={{ borderColor: state.strokeColor }}
                ></label>
              </PopupStrokeButton>
            )}
            {state.hasFill && (
              <PopupFillButton
                board={board}
                key={2}
                currentColor={state.fill}
                title={t('popupToolbar.fillColor')}
              >
                <label
                  className={classNames('fill-label', 'color-label', {
                    'color-white': state.fill && isWhite(removeHexAlpha(state.fill)),
                  })}
                  style={{ backgroundColor: state.fill }}
                ></label>
              </PopupFillButton>
            )}
            {state.hasText && (
              <PopupLinkButton
                board={board}
                key={3}
                title={t('popupToolbar.link')}
              ></PopupLinkButton>
            )}
            {state.isLine && (
              <>
                <ArrowMarkButton board={board} key={4} end={'source'} endProperty={state.source} />
                <ArrowMarkButton board={board} key={5} end={'target'} endProperty={state.target} />
              </>
            )}
            <MoreOptionsButton board={board} key={6} />
          </Stack.Row>
        </Island>
      )}
    </>
  );
};

export const getMindElementState = (board: PlaitBoard, element: MindElement) => {
  const marks = getTextMarksByElement(element);
  return {
    fill: element.fill,
    strokeColor: getStrokeColorByMindElement(board, element),
    strokeStyle: getStrokeStyleByElement(board, element),
    marks,
  };
};

export const getDrawElementState = (board: PlaitBoard, element: PlaitDrawElement) => {
  const marks: Omit<CustomText, 'text'> = getTextMarksByElement(element);
  return {
    fill: element.fill,
    strokeColor: getStrokeColorByDrawElement(board, element),
    strokeStyle: getStrokeStyleByElement(board, element),
    marks,
    source: element?.source || {},
    target: element?.target || {},
  };
};

export const getElementState = (board: PlaitBoard) => {
  const selectedElement = getSelectedElements(board)[0];
  if (MindElement.isMindElement(board, selectedElement)) {
    return getMindElementState(board, selectedElement);
  }
  return getDrawElementState(board, selectedElement as PlaitDrawElement);
};

export const hasFillProperty = (board: PlaitBoard, element: PlaitElement) => {
  if (MindElement.isMindElement(board, element)) {
    return true;
  }
  if (isClosedCustomGeometry(board, element)) {
    return true;
  }
  if (PlaitDrawElement.isDrawElement(element)) {
    return (
      PlaitDrawElement.isShapeElement(element) &&
      !PlaitDrawElement.isImage(element) &&
      !PlaitDrawElement.isText(element) &&
      isClosedDrawElement(element)
    );
  }
  return false;
};

export const hasStrokeProperty = (board: PlaitBoard, element: PlaitElement) => {
  if (MindElement.isMindElement(board, element)) {
    return true;
  }
  if (Freehand.isFreehand(element)) {
    return true;
  }
  if (PlaitDrawElement.isDrawElement(element)) {
    return (
      (PlaitDrawElement.isShapeElement(element) &&
        !PlaitDrawElement.isImage(element) &&
        !PlaitDrawElement.isText(element)) ||
      PlaitDrawElement.isArrowLine(element) ||
      PlaitDrawElement.isVectorLine(element) ||
      PlaitDrawElement.isTable(element)
    );
  }
  return false;
};

export const hasStrokeStyleProperty = (board: PlaitBoard, element: PlaitElement) => {
  return hasStrokeProperty(board, element);
};

export const hasTextProperty = (board: PlaitBoard, element: PlaitElement) => {
  if (MindElement.isMindElement(board, element)) {
    return true;
  }
  if (PlaitDrawElement.isDrawElement(element)) {
    return isDrawElementsIncludeText([element]);
  }
  return false;
};

export const getColorPropertyValue = (color: string) => {
  if (color === NO_COLOR) {
    return null;
  } else {
    return color;
  }
};

const getFontSizeFromMarks = (marks?: Omit<CustomText, 'text'>) => {
  const value = (marks as any)?.['font-size'];
  const size = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(size) && size > 0 ? size : undefined;
};
