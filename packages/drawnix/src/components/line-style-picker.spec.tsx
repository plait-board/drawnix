import React from 'react';
import { PlaitElement, setupTestingBoard, withHistory } from '@plait/core';
import {
  ArrowLineMarkerType,
  ArrowLineShape,
  createArrowLineElement,
  getStrokeWidthByElement,
} from '@plait/draw';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../i18n';
import { getArrowEndState, setStrokeWidth, supportsStrokeWidth } from '../transforms/line-style';
import { ArrowMarkerPicker } from './arrow-mark-picker';
import { LineStylePicker } from './line-style-picker';

const arrow = { marker: ArrowLineMarkerType.arrow };
const none = { marker: ArrowLineMarkerType.none };
let fixture: ReturnType<typeof setupTestingBoard>;
const select = (elements: PlaitElement[]) => {
  fixture = setupTestingBoard([withHistory], elements, { selectedElements: elements });
  return fixture.board;
};
afterEach(() => {
  cleanup();
  fixture.destroy();
});

describe('Line style controls', () => {
  it.each(['Enter', 'Space', 'touch'])('activates width and size once via %s', (input) => {
    const element = createArrowLineElement(
      ArrowLineShape.straight,
      [
        [0, 0],
        [100, 0],
      ],
      none,
      arrow
    );
    const board = select([element]);
    const changeWidth = vi.fn((width: number) => setStrokeWidth(board, width));
    const view = render(
      <I18nProvider initialLanguage="en">
        <LineStylePicker values={[2]} onChange={changeWidth} />
        <ArrowMarkerPicker board={board} end="target" {...getArrowEndState(board, 'target')} />
      </I18nProvider>
    );
    const activate = (name: string) => {
      const button = view.getByRole('button', { name });
      if (input !== 'touch') {
        button.focus();
        const key = { key: input === 'Space' ? ' ' : 'Enter', code: input };
        const boardShortcut = vi.fn((event: KeyboardEvent) => event.preventDefault());
        document.addEventListener('keydown', boardShortcut);
        try {
          expect(fireEvent.keyDown(button, key)).toBe(true);
          expect(boardShortcut).not.toHaveBeenCalled();
        } finally {
          document.removeEventListener('keydown', boardShortcut);
        }
        // jsdom does not synthesize the native keyboard click.
        if (input === 'Space') fireEvent.keyUp(button, key);
        fireEvent.click(button, { detail: 0 });
        if (input === 'Enter') fireEvent.keyUp(button, key);
      } else {
        fireEvent.pointerDown(button, { pointerType: 'touch' });
        fireEvent.pointerUp(button, { pointerType: 'touch' });
        fireEvent.click(button, { detail: 1 });
      }
    };
    activate('Line width — 4 px');
    expect(changeWidth).toHaveBeenCalledTimes(1);
    expect(board.children[0].strokeWidth).toBe(4);
    activate('Arrow size — 200%');
    expect(board.children[0].target.markerScale).toBe(2);
    expect(board.history.undos.map((batch) => batch.length)).toEqual([1, 1]);
    board.undo();
    expect(board.children[0].target).toEqual(arrow);
    expect(board.children[0].strokeWidth).toBe(4);
  });

  it('applies width only to strokeable elements and undoes the whole selection at once', () => {
    const elements = [
      createArrowLineElement(
        ArrowLineShape.straight,
        [
          [0, 0],
          [100, 0],
        ],
        none,
        arrow
      ),
      { type: 'geometry', id: 'shape', shape: 'rectangle', strokeWidth: 3.25 },
      { type: 'vector-line', id: 'vector' },
      { type: 'freehand', id: 'pen' },
      { type: 'geometry', id: 'text', shape: 'text' },
      { type: 'image', id: 'image' },
    ];
    const board = select(elements);
    const view = render(
      <I18nProvider initialLanguage="en">
        <LineStylePicker
          values={elements.filter(supportsStrokeWidth).map(getStrokeWidthByElement)}
          onChange={(width) => setStrokeWidth(board, width)}
        />
      </I18nProvider>
    );
    expect(view.getByText('Mixed')).toBeTruthy();
    const button = view.getByRole('button', { name: 'Line width — 4 px' });
    expect(button.querySelector('path')?.getAttribute('stroke-width')).toBe('4');
    fireEvent.click(button);
    expect(board.children.map((element) => element.strokeWidth)).toEqual([
      4,
      4,
      4,
      4,
      undefined,
      undefined,
    ]);
    expect(board.history.undos).toHaveLength(1);
    board.undo();
    expect(board.children).toEqual(elements);
  });

  it('changes only visible markers, preserving each binding and the opposite end', () => {
    const first = createArrowLineElement(
      ArrowLineShape.straight,
      [
        [0, 0],
        [100, 0],
      ],
      arrow,
      { ...arrow, boundId: 'a', connection: [0, 0.5] }
    );
    const second = createArrowLineElement(
      ArrowLineShape.straight,
      [
        [0, 20],
        [100, 20],
      ],
      none,
      { ...none, boundId: 'b', connection: [1, 0.5] }
    );
    const board = select([first, second]);
    const picker = () => (
      <I18nProvider initialLanguage="en">
        <ArrowMarkerPicker board={board} end="target" {...getArrowEndState(board, 'target')} />
      </I18nProvider>
    );
    const view = render(picker());
    fireEvent.click(view.getByRole('button', { name: 'Arrow size — 200%' }));
    expect(board.children[0].target).toEqual({ ...first.target, markerScale: 2 });
    expect(board.children[1]).toEqual(second);
    fireEvent.pointerUp(view.getByRole('button', { name: 'Arrow' }));
    view.rerender(picker());
    expect(view.getByText('Mixed')).toBeTruthy();
    expect(board.children[1].target).toEqual({ ...second.target, ...arrow });
    fireEvent.click(view.getByRole('button', { name: 'Arrow size — 50%' }));
    expect(board.children[0].target).toEqual({ ...first.target, markerScale: 0.5 });
    expect(board.children[1].target).toEqual({ ...second.target, ...arrow, markerScale: 0.5 });
    expect(board.children.map((line) => line.source)).toEqual([arrow, none]);
    fireEvent.pointerUp(view.getByRole('button', { name: 'None' }));
    view.rerender(picker());
    expect(view.queryByText('Arrow size')).toBeNull();
  });
});
