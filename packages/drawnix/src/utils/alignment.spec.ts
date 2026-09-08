import { withGroup } from '@plait/common';
import {
  cacheSelectedElements,
  getSelectedElements,
  IS_TEXT_EDITABLE,
  PlaitElement,
  Transforms,
  withHistory,
  withOptions,
} from '@plait/core';
import { getArrowLinePoints, withDraw } from '@plait/draw';
import { afterEach, describe, expect, it } from 'vitest';
import { setupDrawnixTestingBoard, DrawnixTestingBoardFixture } from '../../testing';
import { withFreehand } from '../plugins/freehand/with-freehand';
import { alignSelection, AlignmentAction, getAlignmentState } from './alignment';

const rectangles = (): PlaitElement[] => [
  {
    id: 'a',
    type: 'geometry',
    shape: 'rectangle',
    points: [
      [100, 100],
      [180, 160],
    ],
  },
  {
    id: 'b',
    type: 'geometry',
    shape: 'rectangle',
    points: [
      [260, 210],
      [300, 250],
    ],
  },
  {
    id: 'c',
    type: 'geometry',
    shape: 'rectangle',
    points: [
      [500, 360],
      [620, 440],
    ],
  },
];

describe('selection alignment', () => {
  let fixture: DrawnixTestingBoardFixture;
  const setup = (children = rectangles()) => {
    fixture = setupDrawnixTestingBoard(
      [withOptions, withHistory, withDraw, withGroup, withFreehand],
      children,
      {
        selectedElements: children.filter((element) => element.type !== 'group'),
      }
    );
    // These tests exercise real model transforms and history without mounting
    // element renderers. The browser suite covers the rendering callbacks.
    fixture.board.onChange = () => undefined;
    fixture.board.afterChange = () => undefined;
    return fixture.board;
  };

  afterEach(() => fixture?.destroy());

  it.each<[AlignmentAction, number[][]]>([
    [
      'alignLeft',
      [
        [100, 100],
        [100, 210],
        [100, 360],
      ],
    ],
    [
      'alignHorizontalCenter',
      [
        [320, 100],
        [340, 210],
        [300, 360],
      ],
    ],
    [
      'alignRight',
      [
        [540, 100],
        [580, 210],
        [500, 360],
      ],
    ],
    [
      'alignTop',
      [
        [100, 100],
        [260, 100],
        [500, 100],
      ],
    ],
    [
      'alignVerticalCenter',
      [
        [100, 240],
        [260, 250],
        [500, 230],
      ],
    ],
    [
      'alignBottom',
      [
        [100, 380],
        [260, 400],
        [500, 360],
      ],
    ],
    [
      'distributeHorizontal',
      [
        [100, 100],
        [320, 210],
        [500, 360],
      ],
    ],
    [
      'distributeVertical',
      [
        [100, 100],
        [260, 240],
        [500, 360],
      ],
    ],
  ])('%s positions unequal objects and is one undoable action', (action, expected) => {
    const board = setup();
    const before = structuredClone(board.children);
    // An earlier edit must remain in its own undo batch, even in the same tick.
    Transforms.setNode(board, { fill: '#fff' }, [0]);
    const beforeAlignment = structuredClone(board.children);

    alignSelection(board, action);

    expect(board.children.map((element) => element.points![0])).toEqual(expected);
    const afterAlignment = structuredClone(board.children);
    const history = board;
    expect(history.history.undos).toHaveLength(2);
    history.undo();
    expect(board.children).toEqual(beforeAlignment);
    history.undo();
    expect(board.children).toEqual(before);
    history.redo();
    history.redo();
    expect(board.children).toEqual(afterAlignment);
  });

  it('keeps consecutive arrangement commands in separate undo batches', () => {
    const board = setup();
    alignSelection(board, 'alignTop');
    const aligned = structuredClone(board.children);
    alignSelection(board, 'distributeHorizontal');
    board.undo();
    expect(board.children).toEqual(aligned);
  });

  it('aligns an image, text and freehand stroke without changing their contents or sizes', () => {
    const children = rectangles();
    children[0] = { ...children[0], type: 'image', url: 'data:image/png;base64,test' };
    children[1] = {
      ...children[1],
      shape: 'text',
      text: { children: [{ text: 'Keep this text' }] },
    };
    children[2] = {
      ...children[2],
      type: 'freehand',
      shape: 'nibPen',
      points: [
        [500, 360],
        [560, 400],
        [620, 440],
      ],
    };
    const board = setup(children);

    alignSelection(board, 'alignTop');

    expect(board.children.map((element) => element.points)).toEqual([
      [
        [100, 100],
        [180, 160],
      ],
      [
        [260, 100],
        [300, 140],
      ],
      [
        [500, 100],
        [560, 140],
        [620, 180],
      ],
    ]);
    board.children.forEach((element, index) => {
      expect({ ...element, points: children[index].points }).toEqual(children[index]);
    });
  });

  it('moves a nested group as one object and prevents unsupported group distribution', () => {
    const children = rectangles();
    children[0].groupId = 'inner';
    children[1].groupId = 'outer';
    children.push({ id: 'inner', type: 'group', groupId: 'outer' }, { id: 'outer', type: 'group' });
    const board = setup(children);

    expect(getAlignmentState(board)).toEqual({
      canAlign: true,
      canDistribute: false,
      hasGroup: true,
    });
    alignSelection(board, 'distributeHorizontal');
    expect(board.children).toEqual(children);
    alignSelection(board, 'alignRight');
    expect(board.children.slice(0, 3).map((element) => element.points![0])).toEqual([
      [420, 100],
      [580, 210],
      [500, 360],
    ]);
    expect(board.children.slice(3)).toEqual(children.slice(3));
    board.undo();
    expect(board.children).toEqual(children);
  });

  it('excludes selected connectors from layout while preserving their bindings and selection', () => {
    const children = rectangles();
    const line: PlaitElement = {
      id: 'line',
      type: 'arrow-line',
      shape: 'straight',
      points: [
        [180, 130],
        [500, 400],
      ],
      source: { boundId: 'a', connection: [1, 0.5], marker: 'none' },
      target: { boundId: 'c', connection: [0, 0.5], marker: 'none' },
    };
    children.push(line);
    const board = setup(children);

    alignSelection(board, 'alignTop');

    expect(board.children[3]).toEqual(line);
    expect(
      getArrowLinePoints(board, board.children[3] as Parameters<typeof getArrowLinePoints>[1])
    ).toEqual([
      [180, 130],
      [500, 140],
    ]);
    expect(getSelectedElements(board)).toEqual(board.children);
    board.undo();
    expect(
      getArrowLinePoints(board, board.children[3] as Parameters<typeof getArrowLinePoints>[1])
    ).toEqual(line.points);
  });

  it('requires two layout objects for alignment and three for distribution', () => {
    const board = setup();
    cacheSelectedElements(board, [board.children[0]]);
    expect(getAlignmentState(board).canAlign).toBe(false);
    alignSelection(board, 'alignRight');
    cacheSelectedElements(board, board.children.slice(0, 2));
    expect(getAlignmentState(board)).toEqual({
      canAlign: true,
      canDistribute: false,
      hasGroup: false,
    });
    alignSelection(board, 'distributeHorizontal');
    expect(board.children).toEqual(rectangles());
  });

  it('does not mutate a readonly board or one whose text is being edited', () => {
    const board = setup();
    board.options.readonly = true;
    alignSelection(board, 'alignLeft');
    expect(getAlignmentState(board).canAlign).toBe(false);
    board.options.readonly = false;
    IS_TEXT_EDITABLE.set(board, true);
    expect(getAlignmentState(board).canAlign).toBe(false);
    alignSelection(board, 'alignLeft');
    IS_TEXT_EDITABLE.delete(board);
    expect(board.children).toEqual(rectangles());
  });
});
