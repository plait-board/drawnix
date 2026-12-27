import { Alignment, getEditingTextEditor, type ParagraphElement } from '@plait/common';
import { PlaitBoard, PlaitHistoryBoard, Transforms, type PlaitElement } from '@plait/core';
import { PlaitDrawElement, type PlaitText } from '@plait/draw';
import { TextTransforms } from '@plait/text-plugins';
import classNames from 'classnames';
import { useRef, type KeyboardEvent } from 'react';
import { useI18n } from '../../../i18n';

const alignments = Object.values(Alignment);

function getAlignment(paragraph?: ParagraphElement) {
  return paragraph?.align ?? Alignment.left;
}

function setAlignment(board: PlaitBoard, elements: PlaitText[], align: Alignment) {
  const editor = getEditingTextEditor(board, elements);
  if (editor) {
    if (getAlignment(editor.children[0] as ParagraphElement) !== align) {
      TextTransforms.setTextAlign(board, align, [editor]);
    }
    return;
  }
  // Outside editing, change only the paragraph property. Preserve the existing
  // bounds and group all selected nodes in one independent undo step.
  PlaitHistoryBoard.withNewBatch(board, () => {
    for (const element of elements) {
      if (element.text && getAlignment(element.text) !== align) {
        Transforms.setNode(
          board,
          { text: { ...element.text, align } },
          PlaitBoard.findPath(board, element)
        );
      }
    }
  });
}

export function PopupTextAlignment({
  board,
  elements,
}: {
  board: PlaitBoard;
  elements: PlaitElement[];
}) {
  const { t } = useI18n();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  if (!elements.length || !elements.every(PlaitDrawElement.isText) || PlaitBoard.isReadonly(board))
    return null;

  const paragraphs = elements.map((element) => {
    const editor = getEditingTextEditor(board, [element]);
    return editor ? (editor.children[0] as ParagraphElement) : element.text;
  });

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    event.stopPropagation();
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    const last = alignments.length - 1;
    let next: number;
    if (event.key === 'ArrowLeft') next = index === 0 ? last : index - 1;
    else if (event.key === 'ArrowRight') next = index === last ? 0 : index + 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    else return;

    event.preventDefault();
    buttons.current[next]?.focus();
  }

  return (
    <>
      {alignments.map((align, index) => {
        const title = t(`textAlignment.${align}`);
        const selected = paragraphs.every((text) => getAlignment(text) === align);
        const start = 3 + index * 4;
        return (
          <button
            key={align}
            ref={(button) => {
              buttons.current[index] = button;
            }}
            type="button"
            className={classNames(
              'tool-icon tool-icon_type_button tool-icon_size_medium tool-icon_type_button--show property-button',
              { 'tool-icon--selected': selected }
            )}
            title={title}
            aria-label={title}
            aria-pressed={selected}
            onKeyDown={(event) => onKeyDown(event, index)}
            onKeyUp={(event) => event.stopPropagation()}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => setAlignment(board, elements, align)}
          >
            <span className="tool-icon__icon" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
              >
                <path d={`M3 5h18M${start} 10h10M3 15h18M${start} 20h10`} />
              </svg>
            </span>
          </button>
        );
      })}
    </>
  );
}
