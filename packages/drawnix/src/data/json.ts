import { PlaitBoard } from '@plait/core';
import { MIME_TYPES, VERSIONS } from '../constants';
import { fileOpen, fileSave, type FileSystemHandle } from './filesystem';
import { DrawnixExportedData, DrawnixExportedType } from './types';
import { loadFromBlob, normalizeFile } from './blob';

export type DrawnixFileHandle = FileSystemHandle | null;

type FileWithHandle = File & {
  handle?: FileSystemHandle;
};

export const getDefaultName = () => {
  const time = new Date().getTime();
  return time.toString();
};

export const getBaseNameFromFileName = (
  fileName: string,
  extension = 'drawnix'
): string => {
  const normalized = fileName.trim();
  const suffix = `.${extension}`;
  if (normalized.toLowerCase().endsWith(suffix.toLowerCase())) {
    return normalized.slice(0, -suffix.length);
  }
  return normalized.replace(/\.[^./\\]+$/, '');
};

export const resolveSaveFileBaseName = (saveFileName?: string | null): string => {
  const trimmed = saveFileName?.trim();
  return trimmed ? trimmed : getDefaultName();
};

export const getBaseNameFromFileHandle = async (
  fileHandle: DrawnixFileHandle
): Promise<string | null> => {
  if (!fileHandle || !('getFile' in fileHandle)) {
    return null;
  }
  try {
    const file = await fileHandle.getFile();
    return getBaseNameFromFileName(file.name);
  } catch {
    return null;
  }
};

export const resolveSaveStateUpdate = async (
  fileHandle: DrawnixFileHandle,
  currentSaveFileName: string | null
): Promise<{ fileHandle: DrawnixFileHandle; saveFileName: string | null }> => {
  const saveFileName = (await getBaseNameFromFileHandle(fileHandle)) ?? currentSaveFileName;
  return { fileHandle, saveFileName };
};

export const saveAsJSON = async (board: PlaitBoard, name: string = getDefaultName()) => {
  return saveJSON(board, null, name);
};

export const saveJSON = async (
  board: PlaitBoard,
  existingFileHandle: DrawnixFileHandle = null,
  name: string = getDefaultName()
) => {
  const serialized = serializeAsJSON(board);
  const blob = new Blob([serialized], {
    type: MIME_TYPES.drawnix,
  });

  const fileHandle = await fileSave(blob, {
    name,
    extension: 'drawnix',
    description: 'Drawnix file',
    fileHandle: existingFileHandle,
  });
  return { fileHandle };
};

export const loadFromJSON = async (board: PlaitBoard) => {
  const file = await fileOpen({
    description: 'Drawnix files',
    // ToDo: Be over-permissive until https://bugs.webkit.org/show_bug.cgi?id=34442
    // gets resolved. Else, iOS users cannot open `.drawnix` files.
    // extensions: ["json", "drawnix", "png", "svg"],
  });
  const fileHandle = (file as FileWithHandle).handle || null;
  const data = await loadFromBlob(board, await normalizeFile(file));
  const fileName = getBaseNameFromFileName(file.name);
  return { data, fileHandle, fileName };
};

export const isValidDrawnixData = (data?: any): data is DrawnixExportedData => {
  return (
    data &&
    data.type === DrawnixExportedType.drawnix &&
    Array.isArray(data.elements) &&
    typeof data.viewport === 'object'
  );
};

export const serializeAsJSON = (board: PlaitBoard): string => {
  const data = {
    type: DrawnixExportedType.drawnix,
    version: VERSIONS.drawnix,
    source: 'web',
    elements: board.children,
    viewport: board.viewport,
    theme: board.theme,
  };

  return JSON.stringify(data, null, 2);
};
