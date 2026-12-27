import { cleanup, fireEvent, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider, type Language } from '../../i18n';
import { createShapeMatcher } from './search';
import { ShapeLibrary } from './shape-library';

vi.mock('@plait-board/react-board', () => ({ useBoard: () => ({}) }));
vi.mock('../../hooks/use-drawnix', () => ({ useDrawnix: () => ({}) }));

afterEach(cleanup);

function renderLibrary(language: Language) {
  return render(createElement(ShapeLibrary, { onClose: vi.fn() }), {
    wrapper: (props) => createElement(I18nProvider, { ...props, initialLanguage: language }),
  });
}

describe('shape library search', () => {
  it.each<[Language, string, string]>([
    ['zh', '  科技　　机  ＲＯＢ ', '机器人'],
    ['vi', 'vien dia diem BENH', 'Bệnh viện'],
    ['ru', 'СТОЙКА technology сервер', 'Серверная стойка'],
    ['ar', 'الخَوَادِم  رف', 'رف الخوادم'],
  ])('matches all terms across translated labels and IDs in %s', (language, query, name) => {
    const view = renderLibrary(language);
    fireEvent.change(view.getByRole('searchbox'), { target: { value: query } });
    const tiles = view.container.querySelectorAll('.shape-library__tile');
    expect(Array.from(tiles, (tile) => tile.textContent)).toEqual([name]);
  });

  it('matches custom names with decomposed accents and full-width letters', () => {
    const fields = ['Ｃａｆｅ\u0301 Nord', '', 'custom', 'My shapes'];
    expect(createShapeMatcher('nord café my')(...fields)).toBe(true);
    expect(createShapeMatcher('nord sud')(...fields)).toBe(false);
    expect(createShapeMatcher('  \t　')(...fields)).toBe(true);
  });

  it('clears an unsuccessful search and keeps the selected category', () => {
    const view = renderLibrary('en');
    const search = view.getByRole('searchbox') as HTMLInputElement;
    const category = view.getByRole('combobox') as HTMLSelectElement;
    fireEvent.change(category, { target: { value: 'places' } });
    fireEvent.change(search, { target: { value: 'robot' } });
    expect(view.queryByText('No shapes found')).not.toBeNull();
    const clear = view.getByRole('button', { name: 'Cancel Search shapes' });
    clear.focus();
    fireEvent.click(clear);
    expect(search.value).toBe('');
    expect(document.activeElement).toBe(search);
    expect(category.value).toBe('places');
    expect(view.queryByText('House')).not.toBeNull();
    expect(view.queryByText('Robot')).toBeNull();
  });
});
