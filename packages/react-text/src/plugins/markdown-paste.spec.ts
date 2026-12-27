import { createEditor, Transforms } from 'slate';
import { withHistory } from 'slate-history';
import { withReact } from 'slate-react';
import { describe, expect, it } from 'vitest';
import { withInlineLink } from './with-link';
import { withText } from './with-text';

const url = 'https://example.org/a_(b)';

function paste(before: string, after = '', { selected = '', text = url, markdown = true } = {}) {
  const editor = withInlineLink(
    withText(withHistory(withReact(createEditor())), markdown),
    markdown
  );
  editor.children = [{ children: [{ text: before + selected + after }] }];
  Transforms.select(editor, {
    anchor: { path: [0, 0], offset: before.length + selected.length },
    focus: { path: [0, 0], offset: before.length },
  });
  editor.insertData({
    getData: (type: string) => (type === 'text/plain' ? text : ''),
  } as DataTransfer);
  return editor.children;
}

describe('plain text paste', () => {
  it.each([
    ['[site](', ''],
    ['[site](<', ''],
    ['[site](\n  ', ''],
    ['[site](', ')', 'old'],
    ['[site](<', '>)'],
    ['`code ', ''],
    ['``a ` ', '``'],
    ['```ts\n\t', '\n```'],
    ['~~~\n', ''],
    ['# ', ''],
  ])('keeps the URL in the source between %j and %j', (before, after, selected?: string) => {
    expect(paste(before, after, { selected })).toEqual([
      { children: [{ text: before + url + after }] },
    ]);
  });

  it.each([
    ['plain ', ''],
    ['see ', ' here', 'site'],
    ['punctuation ](', ''],
    ['escaped \\` ', ''],
    ['\\[site](', ''],
    ['before ', ' [site]('],
    ['`code` and [site](dest) ', ''],
    ['```\ncode\n```\n', ''],
  ])('creates a native link between %j and %j', (before, after, selected?: string) => {
    expect(paste(before, after, { selected })).toEqual([
      {
        children: [
          { text: before },
          { type: 'link', url, children: [{ text: selected ?? url }] },
          { text: after },
        ],
      },
    ]);
  });

  it('preserves escaped, indented multiline source in a single leaf', () => {
    const text = '\r\n\t\\*raw\\*  \n    ' + url + '\n\n';
    expect(paste('', '', { text })).toEqual([{ children: [{ text }] }]);
  });

  it('keeps whitespace normalization and native links for shape labels', () => {
    expect(paste('', '', { text: '  a\t\tb\n', markdown: false })).toEqual([
      { children: [{ text: 'a b' }] },
    ]);
    expect(paste('[site](', '', { markdown: false })).toEqual([
      {
        children: [
          { text: '[site](' },
          { type: 'link', url, children: [{ text: url }] },
          { text: '' },
        ],
      },
    ]);
  });
});
