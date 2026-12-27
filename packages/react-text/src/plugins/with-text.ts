import { ReactEditor } from 'slate-react';

export const withText = <T extends ReactEditor>(editor: T, preserveWhitespace = false) => {
  const e = editor as T;
  const { insertData, insertText } = e;

  e.insertBreak = () => {
    editor.insertText('\n');
  };

  e.insertSoftBreak = () => {
    editor.insertText('\n');
  };

  e.insertData = (data: DataTransfer) => {
    const text = data.getData('text/plain');
    const plaitData = data.getData(`application/x-slate-fragment`);
    if (!plaitData && text) {
      // The link plugin already checked the original clipboard text.
      // Only normalized labels need another pass through editor.insertText.
      if (preserveWhitespace) insertText(text);
      else e.insertText(text.trim().replace(/\t+/g, ' '));
      return;
    }
    insertData(data);
  };

  return e;
};
