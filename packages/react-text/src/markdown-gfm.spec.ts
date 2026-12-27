import { describe, expect, it } from 'vitest';
import { parseMarkdown } from './markdown';

function parse(text: string) {
  return parseMarkdown({ children: [{ text }] });
}

describe('GFM parsing', () => {
  it('preserves alignment, escaped pipes and reference links in table cells', () => {
    const result = parse(
      'Name | Docs\n:--- | ---:\na\\|b | [guide][ref]\n\n[ref]: https://example.org'
    );
    expect(result?.nodes[0]).toMatchObject({
      type: 'table',
      align: ['left', 'right'],
      children: [
        { type: 'tableRow' },
        {
          type: 'tableRow',
          children: [
            { type: 'tableCell', children: [{ type: 'text', value: 'a|b' }] },
            { type: 'tableCell', children: [{ type: 'link', url: 'https://example.org' }] },
          ],
        },
      ],
    });
  });

  it('distinguishes completed, pending and ordinary list items', () => {
    expect(parse('- [X] done\n- [ ] next\n- other')?.nodes[0]).toMatchObject({
      type: 'list',
      children: [
        { type: 'listItem', checked: true, children: [{ children: [{ value: 'done' }] }] },
        { type: 'listItem', checked: false, children: [{ children: [{ value: 'next' }] }] },
        { type: 'listItem', checked: null },
      ],
    });
  });

  it('parses matching GFM strikethrough delimiters with inline formatting', () => {
    expect(parse('~old~ and ~~**new**~~')?.nodes[0]).toMatchObject({
      type: 'paragraph',
      children: [
        { type: 'delete', children: [{ type: 'text', value: 'old' }] },
        { type: 'text', value: ' and ' },
        { type: 'delete', children: [{ type: 'strong', children: [{ value: 'new' }] }] },
      ],
    });
  });

  it.each([
    ['http://example.org', 'http://example.org'],
    ['HTTPS://example.org', 'HTTPS://example.org'],
    ['www.example.org', 'http://www.example.org'],
    ['user@example.org', 'mailto:user@example.org'],
  ])('links bare %s without trailing punctuation', (label, url) => {
    expect(parse(`${label}.`)?.nodes[0]).toMatchObject({
      type: 'paragraph',
      children: [
        { type: 'link', url, children: [{ type: 'text', value: label }] },
        { type: 'text', value: '.' },
      ],
    });
  });

  it('recognizes tab-indented code even without other Markdown markers', () => {
    expect(parse('  \tcode')?.nodes[0]).toMatchObject({ type: 'code', value: 'code' });
  });

  it('distinguishes a standalone hard break from a plain newline', () => {
    expect(parse('one  \ntwo')?.nodes[0]).toMatchObject({
      type: 'paragraph',
      children: [{ value: 'one' }, { type: 'break' }, { value: 'two' }],
    });
    expect(parse('one\n  two')).toBeUndefined();
  });

  it.each(['left | right', 'ping @team', 'name@local', 'https://', '~~ spaced ~~'])(
    'keeps %j as plain Slate text',
    (text) => {
      expect(parse(text)).toBeUndefined();
    }
  );
});
