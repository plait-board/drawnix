import { PlaitBoard } from '@plait/core';
import { DrawnixFileHandle, resolveSaveStateUpdate, saveAsJSON, saveJSON } from '../data/json';
import { DrawnixBoard } from '../hooks/use-drawnix';
import { i18nInsidePlaitHook } from '../i18n';

export const SAVE_FILE_TOAST_DURATION = 1000;

export const isSaveUserAborted = (error: unknown): boolean => {
  return error instanceof DOMException && error.name === 'AbortError';
};

export const showSaveFileSuccessToast = (board: PlaitBoard) => {
  const { t } = i18nInsidePlaitHook(board);

  (board as DrawnixBoard).showToast?.({
    type: 'success',
    message: t('toast.saveFile.success'),
    duration: SAVE_FILE_TOAST_DURATION,
  });
};

export const persistBoardToFile = async (
  board: PlaitBoard,
  fileHandle: DrawnixFileHandle,
  saveFileName: string | null,
  baseName: string
) => {
  const { fileHandle: nextFileHandle } = await saveJSON(board, fileHandle, baseName);
  showSaveFileSuccessToast(board);
  return resolveSaveStateUpdate(nextFileHandle, saveFileName);
};

export const persistBoardToFileAs = async (
  board: PlaitBoard,
  saveFileName: string | null,
  baseName: string
) => {
  const { fileHandle } = await saveAsJSON(board, baseName);
  showSaveFileSuccessToast(board);
  return resolveSaveStateUpdate(fileHandle, saveFileName);
};
