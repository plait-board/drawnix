import { useState, useEffect, useDeferredValue } from 'react';
import './mermaid-to-drawnix.scss';
import './ttd-dialog.scss';
import { TTDDialogPanels } from './ttd-dialog-panels';
import { TTDDialogPanel } from './ttd-dialog-panel';
import { TTDDialogInput } from './ttd-dialog-input';
import { TTDDialogOutput } from './ttd-dialog-output';
import { TTDDialogSubmitShortcut } from './ttd-dialog-submit-shortcut';
import { useDrawnix } from '../../hooks/use-drawnix';
import { useI18n } from '../../i18n';
import { useBoard } from '@plait-board/react-board';
import {
  getViewportOrigination,
  PlaitBoard,
  PlaitElement,
  WritableClipboardOperationType,
} from '@plait/core';

const MarkdownToDrawnix = () => {
  const { appState, setAppState } = useDrawnix();
  const { t, language } = useI18n();
  const [markdown, setMarkdown] = useState<typeof import('@plait-board/markdown-to-drawnix')>();
  const [text, setText] = useState(() => t('markdown.example'));
  const [value, setValue] = useState<PlaitElement[]>(() => []);
  const deferredText = useDeferredValue(text.trim());
  const [error, setError] = useState<Error | null>(null);
  const board = useBoard();

  useEffect(() => {
    import('@plait-board/markdown-to-drawnix').then(setMarkdown).catch(setError);
  }, []);

  // Update markdown example when language changes
  useEffect(() => {
    setText(t('markdown.example'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  useEffect(() => {
    if (!markdown) return;

    try {
      let mind;
      try {
        mind = markdown.parseMarkdownToDrawnix(deferredText);
      } catch {
        mind = markdown.parseMarkdownToDrawnix(deferredText.replace(/"/g, "'"));
      }
      mind.points = [[0, 0]];
      setValue([mind]);
      setError(null);
    } catch (err) {
      setValue([]);
      setError(err as Error);
    }
  }, [deferredText, markdown]);

  const insertToBoard = () => {
    if (!value.length) {
      return;
    }
    const boardContainerRect = PlaitBoard.getBoardContainer(board).getBoundingClientRect();
    const focusPoint = [boardContainerRect.width / 4, boardContainerRect.height / 2 - 20];
    const zoom = board.viewport.zoom;
    const origination = getViewportOrigination(board);
    const focusX = origination![0] + focusPoint[0] / zoom;
    const focusY = origination![1] + focusPoint[1] / zoom;
    const elements = value;
    board.insertFragment(
      {
        elements: JSON.parse(JSON.stringify(elements)),
      },
      [focusX, focusY],
      WritableClipboardOperationType.paste
    );
    setAppState({ ...appState, openDialogType: null });
  };

  return (
    <>
      <div className="ttd-dialog-desc">{t('dialog.markdown.description')}</div>
      <TTDDialogPanels>
        <TTDDialogPanel label={t('dialog.markdown.syntax')}>
          <TTDDialogInput
            input={text}
            placeholder={t('dialog.markdown.placeholder')}
            onChange={(event) => setText(event.target.value)}
            onKeyboardSubmit={() => {
              insertToBoard();
            }}
          />
        </TTDDialogPanel>
        <TTDDialogPanel
          label={t('dialog.markdown.preview')}
          panelActionDisabled={!value.length}
          panelAction={{
            action: () => {
              insertToBoard();
            },
            label: t('dialog.markdown.insert'),
          }}
          renderSubmitShortcut={() => <TTDDialogSubmitShortcut />}
        >
          <TTDDialogOutput value={value} loaded={!!markdown} error={error} />
        </TTDDialogPanel>
      </TTDDialogPanels>
    </>
  );
};
export default MarkdownToDrawnix;
