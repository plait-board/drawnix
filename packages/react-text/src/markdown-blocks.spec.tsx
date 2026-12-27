import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Text, type TextComponentProps } from './text';

afterEach(cleanup);

function renderGfm(source: string) {
  const props: TextComponentProps = {
    board: {} as TextComponentProps['board'],
    text: { children: [{ text: source }] },
    measureMarkdown: vi.fn(),
  };
  const view = render(<Text {...props} />);
  return { ...view, edit: () => view.rerender(<Text {...props} readonly={false} />) };
}

describe('GFM block previews', () => {
  it('aligns headers and body cells and wraps long text in a fixed-width table', () => {
    const value = 'a'.repeat(120);
    const { getByRole } = renderGfm(
      [
        '| **Name** | Value | Count |',
        '| :--- | :---: | ---: |',
        `| Sample | ${value} | 3 |`,
        '| Short |',
        '| Extra | ok | 4 | ignored |',
      ].join('\n')
    );
    const table = getByRole('table') as HTMLTableElement;
    expect(table.style.tableLayout).toBe('fixed');
    expect(table.style.width).toBe('100%');
    expect(table.tHead?.querySelector('th strong')?.textContent).toBe('Name');
    const [row, short, extra] = table.tBodies[0].rows;
    for (const cells of [table.tHead!.rows[0].cells, row.cells]) {
      expect(Array.from(cells, (cell) => cell.style.textAlign)).toEqual([
        'left',
        'center',
        'right',
      ]);
    }
    expect(row.cells[1].textContent).toBe(value);
    expect(row.cells[1].style.overflowWrap).toBe('anywhere');
    expect(short.cells).toHaveLength(3);
    expect(Array.from(extra.cells, (cell) => cell.textContent)).toEqual(['Extra', 'ok', '4']);
  });

  it('keeps task states static alongside ordinary items and restores the source for editing', () => {
    const source = '- [x] **Done**\n- [ ] Pending\n- Plain';
    const { container, getAllByRole, edit } = renderGfm(source);
    const tasks = getAllByRole('checkbox');
    expect(tasks.map((task) => task.getAttribute('aria-checked'))).toEqual(['true', 'false']);
    expect(tasks.map((task) => task.textContent)).toEqual(['☑', '☐']);
    expect(container.querySelector('input, button, [tabindex="0"]')).toBeNull();
    expect(container.querySelector('li strong')?.textContent).toBe('Done');
    expect(container.querySelector('li:last-child')?.textContent).toBe('Plain');
    edit();
    expect(container.querySelector('[contenteditable=true]')?.textContent).toBe(source);
  });

  it('shows matching footnote labels and safely renders nested content', () => {
    const { container, getByRole } = renderGfm(
      'Text[^Note]\n\n[^Note]: **Details** [bad](javascript:alert(1))\n\n    ![alt](https://example.org/image) <img src=x>'
    );
    expect(container.querySelector('sup')?.textContent).toBe('[Note]');
    const note = getByRole('note');
    expect(note.textContent).toContain('[Note]');
    expect(note.querySelector('p strong')?.textContent).toBe('Details');
    expect(note.textContent).toContain('alt <img src=x>');
    expect(container.querySelector('img, a')).toBeNull();
  });

  it('keeps image descriptions in cloned previews without loading resources', () => {
    const { container } = renderGfm(
      [
        '![Alt](pic "Title") ![](https://example.org/pic "Diagram") ![][Figure] ![](https://example.org/photo)',
        '',
        '[Figure]: https://example.org/fig',
      ].join('\n')
    );
    const clone = container.querySelector('.plait-markdown')!.cloneNode(true) as HTMLElement;
    expect(clone.querySelector('img, a, [src]')).toBeNull();
    expect(clone.textContent).toBe('Alt Diagram Figure [image]');
  });
});
