import {
  getElementsInGroup,
  getSelectedElements,
  PlaitBoard,
  PlaitGroupElement,
  withHistory,
  withOptions,
  withSelection,
} from '@plait/core';
import { PlaitDrawElement, withDraw } from '@plait/draw';
import { waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { setupDrawnixTestingBoard } from '../../../../testing';
import { insertShape } from '../board';
import { catalog } from '../catalog';
import { parseLibrary, type Part } from '../library';
import network from './network.json?raw';

const shapes = parseLibrary(network);

it('ships four named designs distinct from each other and the built-ins', () => {
  expect(shapes.map(({ name }) => name).sort()).toEqual([
    'Network Switch',
    'Security Shield',
    'Storage Array',
    'Wireless Gateway',
  ]);
  const geometry = ({ parts }: { parts: readonly Part[] }) =>
    JSON.stringify(parts.map((part) => part.slice(0, 5)));
  const designs = new Set(catalog.map(geometry));
  for (const shape of shapes) {
    expect(designs.has(geometry(shape))).toBe(false);
    designs.add(geometry(shape));
  }
});

it.each(shapes)(
  'inserts $name twice as independent native groups inside the viewport',
  async ({ parts }) => {
    const { board, destroy } = setupDrawnixTestingBoard(
      [withOptions, withHistory, withSelection, withDraw],
      [],
      { withRoughSVG: true }
    );
    const container = PlaitBoard.getBoardContainer(board);
    vi.spyOn(container, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 256, 256));
    board.viewport = { zoom: 1, origination: [0, 0] };
    try {
      for (let copy = 0; copy < 2; copy++) {
        insertShape(board, parts);
        const groups = board.children.filter(PlaitGroupElement.isGroup);
        expect(groups).toHaveLength(copy + 1);
        const group = groups[copy];
        const elements = getElementsInGroup(board, group);
        expect(elements).toHaveLength(parts.length);
        await waitFor(() => expect(getSelectedElements(board)).toEqual(elements));
        for (const element of elements) {
          expect(PlaitDrawElement.isGeometry(element)).toBe(true);
          const { x, y, width, height } = board.getRectangle(element)!;
          expect(Math.min(x, y)).toBeGreaterThanOrEqual(64);
          expect(Math.max(x + width, y + height)).toBeLessThanOrEqual(192);
        }
      }
      expect(new Set(board.children.map(({ id }) => id)).size).toBe(2 * (parts.length + 1));
    } finally {
      vi.restoreAllMocks();
      destroy();
    }
  }
);
