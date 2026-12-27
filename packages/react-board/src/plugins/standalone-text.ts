import {
  ActiveGenerator,
  clearElementSizeCache,
  type ParagraphElement,
  type PlaitCommonElementRef,
  getTextManages,
  updateElementSizeCache,
  type TextProps,
} from '@plait/common';
import {
  getElementById,
  getSelectedElements,
  PlaitElement,
  RectangleClient,
  type PlaitBoard,
} from '@plait/core';
import { GeometryThreshold, getTextRectangle, PlaitDrawElement, type PlaitText } from '@plait/draw';
import type { TextComponentProps } from '@plait-board/react-text';

const previews = new WeakSet<ParagraphElement>();

// Install after the drawing plugins. Keep the saved points and the native
// rectangle (including handles and padding) while covering any preview overflow.
export function withTextPreviewBounds(board: PlaitBoard) {
  const { getRectangle } = board;
  board.getRectangle = (element) => {
    const original = getRectangle(element);
    if (
      !original ||
      !PlaitDrawElement.isText(element) ||
      !element.text ||
      !previews.has(element.text)
    ) {
      return original;
    }
    const text = getTextRectangle(board, element);
    return RectangleClient.getBoundingRectangle([original, text]);
  };
  return board;
}

export function getMarkdownMeasure(
  container: Element | DocumentFragment,
  { board, text }: TextProps
): TextComponentProps['measureMarkdown'] {
  // TextProps has no owner. Match the registered manager too, since labels can
  // share a paragraph object with another element.
  const owner = board.children.find(
    (element) =>
      element.text === text &&
      PlaitDrawElement.isText(element) &&
      getTextManages(element)[0]?.foreignObject === container
  );
  if (!owner) return;

  const manager = getTextManages(owner)[0];
  // GeometryComponent normally draws its selection directly from points.
  const ref = PlaitElement.getElementRef<PlaitCommonElementRef>(owner);
  const active = ref.getGenerator<ActiveGenerator>(ActiveGenerator.key);
  if (active) {
    const { getRectangle } = active.options;
    active.options.getRectangle = (element) => board.getRectangle(element) ?? getRectangle(element);
  }

  const refresh = () => {
    manager.updateRectangle();
    if (getSelectedElements(board).some((item) => item.id === owner.id)) {
      ref.updateActiveSection();
    }
  };
  return (paragraph, content) => {
    const element = getElementById<PlaitText>(board, owner.id);
    if (element?.text !== paragraph) return;
    if (element.autoSize) {
      content.style.width = 'max-content';
      content.style.minWidth = '100%';
      content.style.maxWidth = `${GeometryThreshold.defaultTextMaxWidth}px`;
    }

    // Plait caches the canvas measurement of the source by paragraph identity.
    // Use unscaled layout pixels for hit testing and the SVG foreignObject.
    let lastWidth = 0;
    let lastHeight = 0;
    let disposed = false;
    const measure = () => {
      if (disposed || !content.offsetHeight) return;
      const width = content.offsetWidth;
      const height = Math.max(content.offsetHeight, content.scrollHeight);
      // Updating a foreignObject can enqueue another observation of its content.
      if (width === lastWidth && height === lastHeight) return;
      lastWidth = width;
      lastHeight = height;
      previews.add(paragraph);
      updateElementSizeCache(board, paragraph, { width, height });
      refresh();
    };
    measure();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(content);

    return () => {
      disposed = true;
      observer?.disconnect();
      previews.delete(paragraph);
      clearElementSizeCache(board, paragraph);
      if (manager.isEditing) {
        refresh();
        return;
      }

      // Plait draws replacement labels before React unmounts the preview.
      // Remeasure their foreignObjects now that the shared paragraph cache is clear.
      for (const item of board.children) {
        if (
          item.text === paragraph &&
          PlaitDrawElement.isGeometry(item) &&
          !PlaitDrawElement.isText(item)
        ) {
          getTextManages(item)[0]?.updateRectangle();
        }
      }
    };
  };
}
