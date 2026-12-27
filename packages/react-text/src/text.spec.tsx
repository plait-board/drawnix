import { Alignment } from '@plait/common';
import { act, cleanup, render } from '@testing-library/react';
import { Editor, Node, Transforms } from 'slate';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Text, type TextComponentProps } from './text';
import { isSafeLink, parseMarkdown } from './markdown';

afterEach(cleanup);

function renderText(source: string, overrides: Partial<TextComponentProps> = {}) {
  let editor!: Editor;
  const props: TextComponentProps = {
    board: {} as TextComponentProps['board'],
    text: { children: [{ text: source }] },
    afterInit: (value) => {
      editor = value as Editor;
    },
    measureMarkdown: vi.fn(),
    ...overrides,
  };
  const view = render(<Text {...props} />);
  return {
    ...view,
    editor,
    update: (next: Partial<TextComponentProps>) => view.rerender(<Text {...props} {...next} />),
  };
}

describe('parseMarkdown', () => {
  it.each([
    ['plain paragraph', undefined],
    ['# Architecture overview on Drawnix', { type: 'heading', depth: 1 }],
    ['1. first\n2. second', { type: 'list', ordered: true }],
    ['\\*escaped\\*', { type: 'paragraph', children: [{ type: 'text', value: '*escaped*' }] }],
    ['`**code**`', { type: 'paragraph', children: [{ type: 'inlineCode', value: '**code**' }] }],
    [
      '[site][ref]\n\n[ref]: https://example.org',
      { type: 'paragraph', children: [{ type: 'link', url: 'https://example.org' }] },
    ],
  ] as const)('parses %j without changing the original leaf', (source, expected) => {
    const leaf = Object.freeze({ text: source });
    const result = parseMarkdown({ children: [leaf] });
    if (!expected) expect(result).toBeUndefined();
    else expect(result?.nodes[0]).toMatchObject(expected);
  });
});

describe('standalone Markdown text', () => {
  it('shows the source in the same Slate editor and previews edits without rewriting it', async () => {
    const source = '# Hello\n**one**\n\n  second  ';
    const stop = vi.fn();
    const measure = vi.fn(() => stop);
    const { editor, container, update } = renderText(source, { measureMarkdown: measure });
    expect(container.querySelector('h1')?.textContent).toBe('Hello');
    expect(container.querySelector('strong')?.textContent).toBe('one');
    expect(measure).toHaveBeenCalledOnce();
    update({ readonly: false });
    expect(stop).toHaveBeenCalledOnce();
    expect(container.querySelector('h1')).toBeNull();
    expect(container.querySelector('[contenteditable=true]')?.textContent).toBe(source);
    const paste = '\n\n```ts\n\tlet x = 1;\n```\n  ';
    await act(async () => {
      Transforms.select(editor, Editor.end(editor, []));
      editor.insertData({
        getData: (type: string) => (type === 'text/plain' ? paste : ''),
      } as DataTransfer);
    });
    const text = editor.children[0] as TextComponentProps['text'];
    update({ text, readonly: true });
    expect(container.querySelector('pre code')?.textContent).toBe('\tlet x = 1;');
    update({ text, readonly: false });
    expect(Node.string(editor)).toBe(source + paste);
    expect(container.querySelector('[contenteditable=true]')?.textContent).toBe(source + paste);
  });

  it('renders nested blocks, soft and hard breaks, strike and escaped delimiters', () => {
    const source = [
      '> **bold and *italic***',
      '',
      '3. ~~one **two**~~',
      '   - `~~literal~~`',
      '',
      '\\*plain\\* and \\~~safe~~',
      'next  ',
      'end',
    ].join('\n');
    const { container } = renderText(source);
    expect(container.querySelector('blockquote strong em')?.textContent).toBe('italic');
    expect(container.querySelector('ol')?.start).toBe(3);
    expect(container.querySelector('ol li del strong')?.textContent).toBe('two');
    expect(container.querySelector('ul li code')?.textContent).toBe('~~literal~~');
    expect(container.querySelectorAll('del')).toHaveLength(1);
    expect(container.textContent).toContain('*plain* and ~~safe~~\nnext');
    expect(container.querySelectorAll('br')).toHaveLength(1);
  });

  it('handles a standalone ordered list and keeps text size, color and paragraph alignment', () => {
    const { container } = renderText('', {
      text: {
        align: Alignment.right,
        children: [{ text: '1. alpha\n2. beta', color: '#123456', 'font-size': '24' }],
      },
    });
    expect(container.querySelectorAll('ol li')).toHaveLength(2);
    const preview = container.querySelector<HTMLElement>('.plait-markdown')!;
    expect(preview.style.color).toBe('rgb(18, 52, 86)');
    expect(preview.getAttribute('plait-font-size')).toBe('24');
    expect(preview.parentElement?.style.textAlign).toBe('right');
  });

  it('applies the same link policy to reference definitions', () => {
    const { container } = renderText(
      '[safe][A] [bad][b]\n\n[a]: https://example.org\n[b]: javascript:alert(1)'
    );
    expect(container.querySelectorAll('a')).toHaveLength(1);
    expect(container.querySelector('a')?.textContent).toBe('safe');
    expect(container.textContent).toBe('safe bad');
  });

  it.each([
    ['[site](', 'https://example.org', false],
    ['# ', 'https://example.org', false],
    ['', 'javascript://example.org', false],
    ['', 'https://example.org', true],
  ] as const)(
    'pastes %j + %j without losing link or source semantics',
    async (source, url, native) => {
      const { editor, container } = renderText(source, { readonly: false });
      await act(async () => {
        Transforms.select(editor, Editor.end(editor, []));
        editor.insertData({
          getData: (type: string) => (type === 'text/plain' ? url : ''),
        } as DataTransfer);
      });
      expect(!!container.querySelector('.plait-board-link')).toBe(native);
      expect(Node.string(editor)).toBe(source + url);
    }
  );

  it('renders safe anchors, inactive unsafe labels, and literal HTML without loading resources', () => {
    const { container } = renderText(
      [
        '[**good**](https://example.org/a_(b)) [mail](mailto:test@example.org)',
        '[bad](JaVaScRiPt&#58;alert(1)) [data](data:text/html,x) [relative](//host)',
        '![image](https://example.org/img) <img onerror=alert(1)>',
        '',
        '<script>alert(1)</script>',
      ].join('\n')
    );
    const links = container.querySelectorAll('a');
    expect(links).toHaveLength(2);
    expect(links[0].href).toBe('https://example.org/a_(b)');
    expect(links[0].rel).toBe('noopener noreferrer');
    expect(links[0].querySelector('strong')?.textContent).toBe('good');
    expect(links[1].href).toBe('mailto:test@example.org');
    expect(container.textContent).toContain('bad data relative');
    expect(container.querySelector('img,script,.plait-board-link')).toBeNull();
    expect(container.textContent).toContain('<script>alert(1)</script>');
  });

  it.each([
    'javascript://example.org',
    'http://',
    'file:///tmp',
    'https://a\nb',
    'mailto:a\u0000b',
    'vbscript:test',
    '//host',
    'https:\\host',
  ])('rejects %j', (url) => {
    expect(isSafeLink(url)).toBe(false);
  });

  it.each(['42.0', 'foo_bar_baz', 'x * y', '**open', '   spaces\n\n  remain  ', '~~open'])(
    'leaves ordinary text %j on the Slate path',
    (source) => {
      const { container } = renderText(source);
      expect(container.querySelector('.plait-markdown')).toBeNull();
      expect(container.textContent).toBe(source);
    }
  );

  it('preserves the native rich text and link paths, and never opts in labels by default', () => {
    const { container, update } = renderText('**label**', { measureMarkdown: undefined });
    expect(container.textContent).toBe('**label**');
    update({ measureMarkdown: vi.fn(), text: { children: [{ text: '**rich**', bold: true }] } });
    expect(container.querySelector('strong')?.textContent).toBe('**rich**');
    update({
      measureMarkdown: vi.fn(),
      text: {
        children: [
          { text: '**raw**' },
          { type: 'link', url: 'https://example.org', children: [{ text: 'native' }] },
          { text: '' },
        ],
      },
    });
    expect(container.querySelector('.plait-board-link')?.getAttribute('data-url')).toBe(
      'https://example.org'
    );
    expect(container.querySelector('.plait-markdown')).toBeNull();
  });
});
