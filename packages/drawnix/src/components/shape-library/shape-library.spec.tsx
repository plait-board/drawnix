import { withGroup } from '@plait/common';
import {
  getElementsInGroup,
  getSelectedElements,
  PlaitBoard,
  PlaitGroupElement,
  PlaitPointerType,
  RectangleClient,
  withOptions,
  withHistory,
  withSelection,
} from '@plait/core';
import { BasicShapes, createGeometryElement, PlaitDrawElement, withDraw } from '@plait/draw';
import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DrawnixTestingBoardFixture, setupDrawnixTestingBoard } from '../../../testing';
import { loadFromBlob } from '../../data/blob';
import { serializeAsJSON } from '../../data/json';
import { DrawnixContext } from '../../hooks/use-drawnix';
import { I18nProvider } from '../../i18n';
import { ExtraToolsButton } from '../toolbar/extra-tools/extra-tools-button';
import { captureSelection, insertShape } from './board';
import { catalog } from './catalog';
import {
  LibraryShape,
  loadLibrary,
  maxBytes,
  parseLibrary,
  saveLibrary,
  serializeLibrary,
  storageKey,
  validParts,
} from './library';

let fixture: DrawnixTestingBoardFixture;
vi.mock('@plait-board/react-board', () => ({ useBoard: () => fixture.board }));

afterEach(() => {
  cleanup();
  if (fixture) PlaitBoard.getBoardContainer(fixture.board).remove();
  fixture?.destroy();
  localStorage.removeItem(storageKey);
  vi.restoreAllMocks();
});

const example: LibraryShape = {
  name: 'Blue sign',
  parts: [['diamond', 5, 8, 80, 60, '#89C7FF', '#263958', 2]],
};

describe('shape library format', () => {
  it('ships distinct, multi-part drawings that obey the same limits as imports', () => {
    expect(catalog.length).toBeGreaterThanOrEqual(12);
    expect(new Set(catalog.map((item) => JSON.stringify(item.parts))).size).toBe(catalog.length);
    for (const item of catalog) {
      expect(item.parts.length).toBeGreaterThan(1);
      expect(validParts(item.parts)).toBe(true);
    }
  });

  it('rejects foreign fields, active content, invalid geometry and oversized data', () => {
    const file = (shape: unknown) => JSON.stringify({ version: 1, shapes: [shape] });
    for (const name of [
      '<script>alert(1)</script>',
      'javascript:alert(1)',
      'https://example.test',
      ' ',
      'x'.repeat(49),
    ]) {
      expect(() => parseLibrary(file({ ...example, name }))).toThrow();
    }
    for (const [key, value] of [
      [0, 'image'],
      [1, null],
      [2, -1],
      [3, 0],
      [4, 3000],
      [5, 'url(https://example.test)'],
      [6, ['#333333']],
      [7, -1],
      [8, 'extra'],
    ] as const) {
      const part: unknown[] = [...example.parts[0]];
      part[key] = value;
      expect(() => parseLibrary(file({ ...example, parts: [part] }))).toThrow();
    }
    for (const input of [
      '{',
      'null',
      '{"version":2,"shapes":[]}',
      file({ ...example, href: 'x' }),
      file({ ...example, parts: Array(25).fill(example.parts[0]) }),
      file({ ...example, parts: [] }),
      file(example).replace('80', '1e400'),
      file(example) + ' '.repeat(maxBytes),
    ]) {
      expect(() => parseLibrary(input)).toThrow();
    }
  });

  it('keeps the last saved collection intact when a merge exceeds capacity', () => {
    saveLibrary([example]);
    expect(() => saveLibrary(Array(49).fill(example))).toThrow();
    expect(loadLibrary()).toEqual([example]);
  });
});

function setup() {
  fixture = setupDrawnixTestingBoard([withOptions, withHistory, withSelection, withDraw], [], {
    pointer: PlaitPointerType.hand,
    withRoughSVG: true,
  });
  const { board } = fixture;
  const container = PlaitBoard.getBoardContainer(board);
  vi.spyOn(container, 'getBoundingClientRect').mockReturnValue(new DOMRect(65, 40, 800, 600));
  return { board, container };
}

describe('native shape insertion', () => {
  it.each([0.5, 2])('centers the rendered bounds and selects the group at %sx', async (zoom) => {
    const { board } = setup();
    board.viewport = { zoom, origination: [-70, 112] };
    insertShape(board, catalog[0].parts);
    const group = board.children.find(PlaitGroupElement.isGroup);
    const elements = getElementsInGroup(board, group!);
    expect(elements).toHaveLength(catalog[0].parts.length);
    expect(elements.every(PlaitDrawElement.isGeometry)).toBe(true);
    const rect = RectangleClient.getBoundingRectangle(
      elements.map((element) => board.getRectangle(element)!)
    );
    expect(rect.width * zoom).toBeCloseTo(160);
    expect(rect.height / rect.width).toBeCloseTo(0.66);
    expect(rect.x + rect.width / 2).toBeCloseTo(-70 + 400 / zoom);
    expect(rect.y + rect.height / 2).toBeCloseTo(112 + 300 / zoom);
    expect(board.pointer).toBe(PlaitPointerType.selection);
    await waitFor(() => expect(getSelectedElements(board)).toEqual(elements));
    expect(validParts(captureSelection(board))).toBe(true);
  });

  it('creates independent IDs, undo batches and a reloadable Drawnix document', async () => {
    const { board } = setup();
    const parts = catalog[2].parts;
    insertShape(board, parts);
    await waitFor(() => expect(getSelectedElements(board)).toHaveLength(parts.length));
    const first = [...board.children];
    insertShape(board, parts);
    const all = [...board.children];
    await waitFor(() => expect(getSelectedElements(board)[0]).toBe(all[first.length]));
    expect(new Set(all.map((e) => e.id)).size).toBe(2 * (parts.length + 1));
    expect(first[0].groupId).not.toBe(all[first.length].groupId);
    board.undo();
    expect(board.children).toEqual(first);
    board.redo();
    expect(board.children).toEqual(all);
    const data = await loadFromBlob(board, new Blob([serializeAsJSON(board)]));
    const reloaded = setupDrawnixTestingBoard([withDraw, withGroup], data.elements);
    try {
      const groups = reloaded.board.children.filter(PlaitGroupElement.isGroup);
      expect(groups).toHaveLength(2);
      expect(getElementsInGroup(reloaded.board, groups[0])).toEqual(first.slice(0, -1));
    } finally {
      reloaded.destroy();
    }
  });

  it('captures a selection without board metadata and refuses lossy text copies', () => {
    const element = createGeometryElement(
      BasicShapes.rectangle,
      [
        [-30, 40],
        [70, 90],
      ],
      ''
    );
    fixture = setupDrawnixTestingBoard([withDraw], [element], { selectedElements: [element] });
    expect(captureSelection(fixture.board)).toEqual([
      ['rectangle', 0, 0, 100, 50, 'none', '#333333', 2],
    ]);
    element.text = createGeometryElement(BasicShapes.rectangle, element.points, 'Label').text;
    expect(captureSelection(fixture.board)).toBeNull();
  });
});

it('opens from Extra Tools, filters previews and supports saving, deleting and importing', async () => {
  const { board, container } = setup();
  document.body.append(container);
  const appState = board.appState;
  const view = render(
    <I18nProvider initialLanguage="en">
      <DrawnixContext.Provider value={{ appState, setAppState: vi.fn(), showToast: vi.fn() }}>
        <ExtraToolsButton />
      </DrawnixContext.Provider>
    </I18nProvider>
  );
  const panel = within(container);
  const click = (name: string) => fireEvent.click(panel.getByRole('button', { name }));
  const open = () => {
    fireEvent.click(view.getByRole('button', { name: 'Extra Tools' }));
    click('Shape library');
  };
  open();
  fireEvent.change(panel.getByRole('combobox'), { target: { value: 'places' } });
  expect(panel.queryByText('Robot')).toBeNull();
  fireEvent.change(panel.getByRole('searchbox'), { target: { value: 'HOU' } });
  expect(container.querySelectorAll('svg')).toHaveLength(1);
  click('House');
  await waitFor(() => expect(getSelectedElements(board).length).toBeGreaterThan(1));
  open();
  click('+ Add selection');
  fireEvent.change(panel.getByLabelText('Shape name'), { target: { value: 'Home' } });
  click('Save');
  expect(loadLibrary()[0].name).toBe('Home');
  click('Delete Home');
  expect(loadLibrary()).toEqual([]);
  const upload = (text: string) =>
    fireEvent.change(panel.getByLabelText('Import JSON'), {
      target: { files: [new File([text], 'shapes.json')] },
    });
  upload(serializeLibrary([example]));
  await panel.findByText('Blue sign');
  upload('{"version":1,"shapes":[null]}');
  await panel.findByRole('alert');
  expect(loadLibrary()).toEqual([example]);
  click('Blue sign');
  await waitFor(() => expect(getSelectedElements(board)).toHaveLength(1));
  expect(board.children[board.children.length - 1]?.shape).toBe('diamond');
});
