import { type PlaitTextBoard, type RenderComponentRef, type TextProps } from '@plait/common';
import { FLUSHING, type PlaitBoard } from '@plait/core';
import { createRoot } from 'react-dom/client';
import { Text } from '@plait-board/react-text';
import { ReactEditor } from 'slate-react';
import { getMarkdownMeasure } from './standalone-text';
import type { ReactBoard } from './board';

export const withReact = (board: PlaitBoard & PlaitTextBoard) => {
  const newBoard = board as PlaitBoard & PlaitTextBoard & ReactBoard;

  newBoard.renderText = (container: Element | DocumentFragment, props: TextProps) => {
    const root = createRoot(container);
    let currentEditor: ReactEditor;
    let focusTimer: ReturnType<typeof setTimeout>;
    const measureMarkdown = getMarkdownMeasure(container, props);
    let destroyed = false;
    let newProps = { ...props };
    // Firefox may commit an IME edit in the same task as Plait's provisional
    // resize. Wait for Plait to rebind the text manager to the resized element.
    const onChange: TextProps['onChange'] = (change) => {
      if (measureMarkdown && FLUSHING.get(board)) {
        const operations = [...change.operations];
        queueMicrotask(() => {
          if (!destroyed) newProps.onChange?.({ ...change, operations });
        });
      } else {
        newProps.onChange?.(change);
      }
    };
    const render = () =>
      root.render(
        <Text
          {...newProps}
          onChange={onChange}
          measureMarkdown={measureMarkdown}
          afterInit={(editor) => {
            currentEditor = editor as ReactEditor;
            props.afterInit?.(editor);
          }}
        />
      );
    render();
    const ref: RenderComponentRef<TextProps> = {
      destroy: () => {
        destroyed = true;
        clearTimeout(focusTimer);
        setTimeout(() => {
          root.unmount();
        }, 0);
      },
      update: (updatedProps: Partial<TextProps>) => {
        const hasUpdated =
          updatedProps &&
          newProps &&
          !Object.keys(updatedProps).every(
            (key) => updatedProps[key as keyof TextProps] === newProps[key as keyof TextProps]
          );
        if (!hasUpdated) {
          return;
        }
        const readonly = newProps.readonly ?? true;
        newProps = { ...newProps, ...updatedProps };
        render();

        if (readonly && newProps.readonly === false) {
          focusTimer = setTimeout(() => {
            ReactEditor.focus(currentEditor);
          }, 100);
        } else if (!readonly && newProps.readonly) {
          clearTimeout(focusTimer);
          if (!currentEditor) return;
          ReactEditor.blur(currentEditor);
          ReactEditor.deselect(currentEditor);
        }
      },
    };
    return ref;
  };

  return newBoard;
};
