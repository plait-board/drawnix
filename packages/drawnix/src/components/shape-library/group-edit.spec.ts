import { PropertyTransforms } from '@plait/common';
import {
  getElementById,
  getElementsInGroup,
  getSelectedElements,
  PlaitBoard,
  type PlaitElement,
  PlaitGroupElement,
  Transforms,
  withHistory,
  withOptions,
  withSelection,
} from '@plait/core';
import { BasicShapes, createGeometryElement, withDraw } from '@plait/draw';
import { waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { setupDrawnixTestingBoard } from '../../../testing';
import { insertShape } from './board';
import { catalog } from './catalog';

it('undoes and redoes ungrouping and a single-part fill without changing the other copy', async ({
  onTestFinished,
}) => {
  const existing = createGeometryElement(
    BasicShapes.rectangle,
    [
      [10, 10],
      [50, 40],
    ],
    'Existing'
  );
  const { board, destroy } = setupDrawnixTestingBoard(
    [withOptions, withHistory, withSelection, withDraw],
    [structuredClone(existing)],
    { withRoughSVG: true }
  );
  const container = PlaitBoard.getBoardContainer(board);
  const rect = vi
    .spyOn(container, 'getBoundingClientRect')
    .mockReturnValue(new DOMRect(0, 0, 800, 600));
  onTestFinished(() => {
    rect.mockRestore();
    destroy();
  });

  const parts = catalog[0].parts;
  function expectSelection(expected: PlaitElement[]) {
    const selected = getSelectedElements(board);
    expect(selected.map((element) => element.id)).toEqual(expected.map((element) => element.id));
    for (const element of selected) {
      expect(getElementById(board, element.id)).toBe(element);
    }
  }

  async function insertCopy() {
    const start = board.children.length;
    insertShape(board, parts);
    const group = board.children.slice(start).find(PlaitGroupElement.isGroup)!;
    const members = getElementsInGroup(board, group);
    expect(members).toHaveLength(parts.length);
    await waitFor(() => expectSelection(members));
    return { group, members };
  }

  const first = await insertCopy();
  const untouched = structuredClone([existing, ...first.members, first.group]);
  const { group, members } = await insertCopy();
  const grouped = structuredClone([...members, group]);
  const detached: PlaitElement[] = structuredClone(members).map((part) => ({
    ...part,
    groupId: undefined,
  }));
  const target = detached[1];
  const fill = '#D12155';
  const edited = detached.map((part) => (part === target ? { ...part, fill } : part));

  async function expectState(copy: PlaitElement[], selection = [target]) {
    // Let Plait flush the operation batch and run its selection handlers.
    await Promise.resolve();
    expect(board.children).toEqual([...untouched, ...copy]);
    expect(getElementById(board, group.id)).toEqual(copy.find(PlaitGroupElement.isGroup));
    expectSelection(selection);
  }

  expect(new Set(board.children.map((element) => element.id)).size).toBe(board.children.length);
  await expectState(grouped, members);
  Transforms.removeGroup(board);
  await expectState(detached, members);

  Transforms.addSelectionWithTemporaryElements(board, [getSelectedElements(board)[1]]);
  await waitFor(() => expectSelection([target]));
  expect(target.fill).not.toBe(fill);
  PropertyTransforms.setFillColor(board, fill, {});
  await expectState(edited);

  board.undo();
  await expectState(detached);
  board.undo();
  await expectState(grouped);
  board.redo();
  await expectState(detached);
  board.redo();
  await expectState(edited);
});
