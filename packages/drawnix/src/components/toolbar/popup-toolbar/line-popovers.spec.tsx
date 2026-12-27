import { StrokeStyle } from '@plait/common';
import { PlaitBoard, setupTestingBoard, withHistory } from '@plait/core';
import { ArrowLineMarkerType, ArrowLineShape, createArrowLineElement } from '@plait/draw';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../../i18n';
import * as lineStyle from '../../../transforms/line-style';
import { ArrowMarkButton } from './arrow-mark-button';
import { PopupStrokeButton } from './stroke-button';

let fixture: ReturnType<typeof setupTestingBoard>;
vi.mock('@plait-board/react-board', () => ({ useBoard: () => fixture.board }));

afterEach(() => {
  cleanup();
  PlaitBoard.getBoardContainer(fixture.board).remove();
  fixture.destroy();
  vi.restoreAllMocks();
});

function setup() {
  const line = createArrowLineElement(
    ArrowLineShape.straight,
    [
      [0, 0],
      [100, 0],
    ],
    { marker: ArrowLineMarkerType.none },
    { marker: ArrowLineMarkerType.arrow }
  );
  fixture = setupTestingBoard([withHistory], [line], { selectedElements: [line] });
  const { board } = fixture;
  document.body.append(PlaitBoard.getBoardContainer(board));
  const toolbar = () => (
    <I18nProvider initialLanguage="en">
      <PopupStrokeButton board={board} title="Stroke" currentColor="#000000" hasStrokeStyle />
      <ArrowMarkButton board={board} end="target" endProperty={board.children[0].target} />
    </I18nProvider>
  );
  const view = render(toolbar());
  return { board, refresh: () => view.rerender(toolbar()) };
}

const button = (name: string) => screen.getByRole('button', { name });

it.each(['Enter', 'Space', 'touch', 'mouse'])(
  'operates both line popovers via %s',
  async (input) => {
    const { board, refresh } = setup();
    const changeEnd = vi.spyOn(lineStyle, 'setArrowEnd');
    const activate = async (name: string) => {
      const target = button(name);
      if (input === 'mouse' || input === 'touch') {
        fireEvent.pointerDown(target, { pointerType: input });
        fireEvent.pointerUp(target, { pointerType: input });
        fireEvent.click(target, { detail: 1 });
        return;
      }
      await act(async () => target.focus());
      expect(document.activeElement).toBe(target);
      const key = { key: input === 'Space' ? ' ' : 'Enter', code: input };
      const shortcut = vi.fn((event: KeyboardEvent) => event.preventDefault());
      document.addEventListener('keydown', shortcut);
      try {
        expect(fireEvent.keyDown(target, key)).toBe(true);
        expect(shortcut).not.toHaveBeenCalled();
      } finally {
        document.removeEventListener('keydown', shortcut);
      }
      // jsdom needs the native click supplied at the browser's activation point.
      if (input === 'Space') expect(fireEvent.keyUp(target, key)).toBe(true);
      fireEvent.click(target, { detail: 0 });
      if (input === 'Enter') fireEvent.keyUp(target, key);
    };

    await activate('Stroke');
    await waitFor(() => expect(document.activeElement).toBe(button('Line width — 1 px')));
    await activate('Line width — 4 px');
    await activate('Stroke — Dashed');
    expect(board.children[0]).toMatchObject({ strokeWidth: 4, strokeStyle: StrokeStyle.dashed });
    await activate('Stroke');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    await activate('End — Arrow');
    await waitFor(() => expect(document.activeElement).toBe(button('None')));
    await activate('Arrow size — 150%');
    refresh();
    await activate('None');
    refresh();
    expect(screen.queryByRole('group', { name: 'Arrow size' })).toBeNull();
    expect(board.children[0].target).toEqual({
      marker: ArrowLineMarkerType.none,
      markerScale: 1.5,
    });
    await activate('Arrow');
    refresh();
    expect(changeEnd).toHaveBeenCalledTimes(3);
    expect(board.children[0].target).toEqual({
      marker: ArrowLineMarkerType.arrow,
      markerScale: 1.5,
    });
    expect(button('Arrow size — 150%').classList.contains('tool-icon--selected')).toBe(true);
    button('Arrow').focus();
    fireEvent.keyDown(button('Arrow'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(button('End — Arrow')));
  }
);
