import { CustomElement, LinkElement } from '@plait/common';
import { CustomEditor, RenderElementPropsFor } from '../custom-types';
import { isUrl, LinkEditor } from '@plait/text-plugins';
import { Editor, Range } from 'slate';
import { isSafeLink, parseMarkdown } from '../markdown';

// Put this at the start and end of an inline component to work around this Chromium bug:
// https://bugs.chromium.org/p/chromium/issues/detail?id=1249405
export const InlineChromiumBugfix = () => (
  <span contentEditable={false} style={{ fontSize: 0 }}>
    {String.fromCodePoint(160) /* Non-breaking space */}
  </span>
);

export const LinkComponent = ({
  attributes,
  children,
  element,
}: RenderElementPropsFor<LinkElement>) => {
  return (
    <a
      {...attributes}
      style={{
        textDecoration: 'none',
        cursor: 'inherit',
      }}
      data-url={element.url}
      className="plait-board-link"
    >
      <InlineChromiumBugfix />
      {children}
      <InlineChromiumBugfix />
    </a>
  );
};

function isMarkdownInsertion(editor: CustomEditor) {
  if (!editor.selection) return false;
  const [start, end] = Range.edges(editor.selection);
  const before = Editor.string(editor, {
    anchor: Editor.start(editor, [start.path[0]]),
    focus: start,
  });
  const after = Editor.string(editor, { anchor: end, focus: Editor.end(editor, [end.path[0]]) });

  // Probe the replacement range with a neutral character so URL punctuation
  // cannot change the surrounding Markdown syntax.
  const inMarkdown = (suffix: string) => {
    const parsed = parseMarkdown({ children: [{ text: before + 'x' + suffix }] });
    return parsed?.nodes.some((node) => {
      const spans = node.type === 'paragraph' ? node.children : [node];
      return spans.some(
        ({ type, position }) =>
          type !== 'text' &&
          type !== 'html' &&
          position &&
          position.start.offset! <= before.length &&
          before.length < position.end.offset!
      );
    });
  };

  if (inMarkdown(after)) return true;
  // Try closing unfinished syntax and let Markdown resolve escapes and pairs.
  // '>' closes an angle-bracket destination and is valid in a bare one too.
  const line = before.slice(before.lastIndexOf('\n') + 1);
  const ticks = line.match(/`+/g)?.pop();
  if (!ticks && !before.includes('](')) return false;
  return inMarkdown('>)' + (ticks ?? ''));
}

export const withInlineLink = (editor: CustomEditor, markdown = false) => {
  const { insertData, insertText, isInline } = editor;

  const shouldWrap = (text: string) => {
    if (!text || !isUrl(text)) return false;
    return !markdown || (isSafeLink(text) && !isMarkdownInsertion(editor));
  };

  editor.isInline = (element: CustomElement) => {
    return (
      ((element as LinkElement).type && ['link'].includes((element as LinkElement).type)) ||
      isInline(element)
    );
  };

  editor.insertText = (text) => {
    if (shouldWrap(text)) {
      LinkEditor.wrapLink(editor, text, text);
    } else {
      insertText(text);
    }
  };

  editor.insertData = (data) => {
    const text = data.getData('text/plain');

    if (shouldWrap(text)) {
      LinkEditor.wrapLink(editor, text, text);
    } else {
      insertData(data);
    }
  };

  return editor;
};
