import { cleanup, fireEvent, render } from '@testing-library/react';
import { Alignment, PlaitCommonElementRef, TextManage } from '@plait/common';
import {
  ELEMENT_TO_REF,
  getSelectedElements,
  RectangleClient,
  setupTestingBoard,
  withHistory,
} from '@plait/core';
import { BasicShapes, createGeometryElement } from '@plait/draw';
import { createEditor, Transforms } from 'slate';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../../i18n';
import { PopupTextAlignment } from './text-alignment';

afterEach(cleanup);

function setup(shapes: BasicShapes[], readonly = false) {
  const elements = shapes.map((shape) =>
    createGeometryElement(
      shape,
      [
        [0, 0],
        [180, 60],
      ],
      '**source**'
    )
  );
  const { board, destroy } = setupTestingBoard([withHistory], elements, {
    selectedElements: elements,
    boardOptions: { readonly },
  });
  const onKey = vi.fn();
  const toolbar = () => (
    <I18nProvider initialLanguage="en">
      <div onKeyDown={onKey} onKeyUp={onKey}>
        <PopupTextAlignment board={board} elements={getSelectedElements(board)} />
      </div>
    </I18nProvider>
  );
  const view = render(toolbar());
  return { ...view, board, destroy, elements, onKey, refresh: () => view.rerender(toolbar()) };
}

describe('text alignment', () => {
  it('saves a paragraph property and undoes a multi-selection in a single step', () => {
    const { getByRole, board, destroy, elements } = setup([BasicShapes.text, BasicShapes.text]);
    const left = getByRole('button', { name: 'Align left', pressed: true });
    expect(left.classList.contains('tool-icon--selected')).toBe(true);
    fireEvent.click(left);
    expect(board.history.undos).toHaveLength(0);
    fireEvent.click(getByRole('button', { name: 'Align right' }));
    const saved = JSON.parse(JSON.stringify(board.children));
    expect(saved).toEqual(
      elements.map((element) => ({
        ...element,
        text: { ...element.text, align: 'right' },
      }))
    );
    expect(board.history.undos).toHaveLength(1);
    board.undo();
    expect(board.children).toEqual(elements);
    board.redo();
    expect(board.children).toEqual(saved);
    destroy();
  });

  it('only announces a pressed button when the selected texts agree', () => {
    const { elements, refresh, getByRole, getAllByRole, container, destroy } = setup([
      BasicShapes.text,
      BasicShapes.text,
    ]);
    elements[1].text!.align = Alignment.right;
    refresh();
    expect(getAllByRole('button', { pressed: false })).toHaveLength(3);
    expect(container.querySelector('.tool-icon--selected')).toBeNull();
    fireEvent.click(getByRole('button', { name: 'Align center' }));
    refresh();
    const center = getByRole('button', { pressed: true });
    expect(center.title).toBe('Align center');
    expect(center.classList.contains('tool-icon--selected')).toBe(true);
    destroy();
  });

  it.each([
    { selection: 'caret', offset: 4 },
    { selection: 'backward selection', offset: 1 },
  ])('aligns the active Slate paragraph and preserves the $selection', ({ offset }) => {
    const { board, elements, refresh, getByRole, destroy } = setup([BasicShapes.text]);
    const [element] = elements;
    const editor = createEditor();
    const paragraph = element.text!;
    element.text = { ...paragraph, align: Alignment.center };
    editor.children = [paragraph];
    const range = { anchor: { path: [0, 0], offset: 4 }, focus: { path: [0, 0], offset } };
    Transforms.select(editor, range);
    const manager = new TextManage(board, {
      getRectangle: () => RectangleClient.getRectangleByPoints(element.points),
    });
    manager.editor = editor;
    manager.isEditing = true;
    const ref = new PlaitCommonElementRef();
    ref.initializeTextManage(manager);
    ELEMENT_TO_REF.set(element, ref);
    refresh();
    // Implicit left alignment is already active in Slate, even if the board still says center.
    fireEvent.click(getByRole('button', { name: 'Align left', pressed: true }));
    expect(editor.operations.some((operation) => operation.type === 'set_node')).toBe(false);
    const right = getByRole('button', { name: 'Align right' });
    expect(fireEvent.pointerDown(right)).toBe(false);
    fireEvent.click(right);
    refresh();
    expect(editor.selection).toEqual(range);
    expect(editor.children).toEqual([{ ...paragraph, align: Alignment.right }]);
    expect(getByRole('button', { pressed: true })).toBe(right);
    expect(board.history.undos).toHaveLength(0);
    destroy();
  });

  it('moves focus within the controls and keeps key events away from board shortcuts', () => {
    const { getByRole, board, onKey, refresh, destroy } = setup([BasicShapes.text]);
    const left = getByRole('button', { name: 'Align left' });
    const center = getByRole('button', { name: 'Align center' });
    const right = getByRole('button', { name: 'Align right' });
    left.focus();
    expect(fireEvent.keyDown(left, { key: 'ArrowLeft' })).toBe(false);
    expect(document.activeElement).toBe(right);
    fireEvent.keyDown(right, { key: 'Home' });
    expect(document.activeElement).toBe(left);
    fireEvent.keyDown(left, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(center);
    fireEvent.keyDown(center, { key: 'End' });
    expect(document.activeElement).toBe(right);
    expect(board.history.undos).toHaveLength(0);
    for (const key of ['Tab', 'Delete', 'Enter', ' ']) {
      expect(fireEvent.keyDown(right, { key })).toBe(true);
      expect(fireEvent.keyUp(right, { key })).toBe(true);
    }
    expect(onKey).not.toHaveBeenCalled();
    // jsdom does not dispatch the native button click after Space.
    fireEvent.click(right, { detail: 0 });
    refresh();
    expect(getByRole('button', { pressed: true })).toBe(right);
    expect(document.activeElement).toBe(right);
    destroy();
  });

  it('does not offer alignment for labels, mixed selections or read-only boards', () => {
    for (const fixture of [
      setup([BasicShapes.rectangle]),
      setup([BasicShapes.rectangle, BasicShapes.text]),
      setup([BasicShapes.text], true),
    ]) {
      expect(fixture.container.querySelector('button')).toBeNull();
      fixture.destroy();
    }
  });
});
