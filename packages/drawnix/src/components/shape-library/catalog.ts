import type { Part } from './library';

const ink = '#263958';
const paper = '#F8FBFF';
const blue = '#89C7FF';
const mint = '#6CD9BB';
const gold = '#FFCA61';
const coral = '#FF8878';
const violet = '#B5A6FA';

const rect = (x: number, y: number, w: number, h: number, fill: string, stroke = ink): Part => [
  'rectangle',
  x,
  y,
  w,
  h,
  fill,
  stroke,
  1.5,
];
const oval = (x: number, y: number, w: number, h: number, fill: string, stroke = ink): Part => [
  'ellipse',
  x,
  y,
  w,
  h,
  fill,
  stroke,
  1.5,
];
const triangle = (x: number, y: number, w: number, h: number, fill: string): Part => [
  'triangle',
  x,
  y,
  w,
  h,
  fill,
  ink,
  1.5,
];

export const categories = ['all', 'technology', 'places', 'work', 'custom'] as const;

export const catalog = [
  {
    id: 'laptop',
    category: 'technology',
    parts: [
      rect(8, 0, 84, 58, ink),
      rect(12, 4, 76, 50, blue),
      rect(0, 58, 100, 8, paper),
      rect(40, 58, 20, 3, violet),
      rect(22, 17, 26, 3, ink),
      rect(22, 27, 43, 3, paper, paper),
      rect(22, 37, 34, 3, ink),
    ],
  },
  {
    id: 'server',
    category: 'technology',
    parts: [0, 28, 56].flatMap((y) => [
      rect(0, y, 88, 24, paper),
      oval(8, y + 6, 12, 12, y === 56 ? gold : mint),
      rect(34, y + 8, 44, 8, ink),
      rect(38, y + 10, 20, 4, blue, blue),
    ]),
  },
  {
    id: 'camera',
    category: 'technology',
    parts: [
      rect(12, 6, 12, 8, coral),
      rect(32, 0, 34, 16, ink),
      rect(0, 12, 96, 58, paper),
      rect(0, 26, 96, 30, violet),
      oval(24, 17, 48, 48, paper),
      oval(31, 24, 34, 34, ink),
      oval(38, 29, 12, 12, blue),
      rect(77, 17, 12, 4, gold),
    ],
  },
  {
    id: 'robot',
    category: 'technology',
    parts: [
      rect(41, 6, 6, 20, ink),
      oval(38, 0, 12, 12, coral),
      rect(0, 36, 88, 24, gold),
      rect(8, 20, 72, 54, paper),
      rect(16, 28, 56, 28, ink),
      oval(24, 35, 14, 14, mint),
      oval(50, 35, 14, 14, mint),
      rect(34, 63, 20, 3, ink),
    ],
  },
  {
    id: 'house',
    category: 'places',
    parts: [
      rect(68, 10, 12, 32, gold),
      rect(12, 38, 72, 48, paper),
      triangle(0, 0, 96, 42, coral),
      rect(24, 54, 20, 32, gold),
      oval(36, 69, 4, 4, ink),
      rect(56, 54, 16, 16, blue),
    ],
  },
  {
    id: 'hospital',
    category: 'places',
    parts: [
      rect(0, 26, 96, 54, blue),
      rect(8, 36, 80, 10, paper),
      rect(8, 54, 80, 10, paper),
      rect(26, 0, 44, 80, paper),
      rect(42, 12, 12, 32, coral, coral),
      rect(32, 22, 32, 12, coral, coral),
      rect(36, 56, 24, 24, mint),
      rect(47, 56, 2, 24, ink),
    ],
  },
  {
    id: 'store',
    category: 'places',
    parts: [
      rect(6, 10, 84, 64, paper),
      rect(16, 40, 32, 22, blue),
      rect(58, 40, 22, 34, mint),
      ...[0, 16, 32, 48, 64, 80].map((x, i) => rect(x, 0, 16, 26, i % 2 ? paper : coral)),
    ],
  },
  {
    id: 'park',
    category: 'places',
    parts: [
      rect(20, 48, 8, 36, gold),
      rect(66, 48, 8, 36, gold),
      oval(44, 6, 52, 58, mint),
      triangle(0, 18, 48, 44, mint),
      triangle(4, 0, 40, 38, mint),
      rect(4, 82, 88, 4, ink),
    ],
  },
  {
    id: 'calendar',
    category: 'work',
    parts: [
      rect(0, 8, 88, 72, paper),
      rect(0, 8, 88, 20, coral),
      rect(16, 0, 8, 16, ink),
      rect(64, 0, 8, 16, ink),
      ...[14, 38, 62].flatMap((x) => [
        rect(x, 38, 12, 10, blue),
        rect(x, 58, 12, 10, x === 38 ? gold : blue),
      ]),
    ],
  },
  {
    id: 'briefcase',
    category: 'work',
    parts: [
      rect(30, 0, 36, 22, 'none'),
      rect(0, 14, 96, 58, gold),
      rect(0, 14, 96, 26, coral),
      rect(38, 34, 20, 14, paper),
      rect(45, 39, 6, 4, ink),
    ],
  },
  {
    id: 'chart',
    category: 'work',
    parts: [
      rect(42, 62, 8, 18, ink),
      rect(24, 78, 44, 4, ink),
      rect(4, 4, 84, 58, paper),
      rect(0, 0, 92, 6, ink),
      rect(16, 38, 14, 16, coral),
      rect(39, 26, 14, 28, gold),
      rect(62, 14, 14, 40, mint),
    ],
  },
  {
    id: 'target',
    category: 'work',
    parts: [0, 10, 20, 30, 40].map((n, i) =>
      oval(n, n, 96 - 2 * n, 96 - 2 * n, i % 2 ? paper : coral)
    ),
  },
] as const;
