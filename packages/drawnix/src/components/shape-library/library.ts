export const kinds = ['rectangle', 'ellipse', 'triangle', 'diamond'] as const;
export type Part = [
  kind: (typeof kinds)[number],
  x: number,
  y: number,
  width: number,
  height: number,
  fill: string,
  stroke: string,
  strokeWidth: number,
];

export interface LibraryShape {
  name: string;
  parts: Part[];
}

export const storageKey = 'drawnix.shapeLibrary.v1';
export const maxBytes = 128 * 1024;
export const maxParts = 24;
const maxShapes = 48;

export function bounds(parts: readonly Part[]) {
  const left = Math.min(...parts.map(([, x]) => x));
  const top = Math.min(...parts.map(([, , y]) => y));
  const width = Math.max(...parts.map(([, x, , w]) => x + w)) - left;
  const height = Math.max(...parts.map(([, , y, , h]) => y + h)) - top;
  return { left, top, width, height };
}

export function validName(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= 48 &&
    value.trim() === value &&
    /^[\p{L}\p{N}][\p{L}\p{M}\p{N} _-]*$/u.test(value)
  );
}

function color(value: unknown) {
  return typeof value === 'string' && /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(value);
}

function validPart(part: unknown): part is Part {
  if (!Array.isArray(part) || part.length !== 8) return false;
  const [kind, x, y, w, h, fill, stroke, weight] = part;
  return (
    kinds.includes(kind) &&
    [x, y, w, h, weight].every(Number.isFinite) &&
    x >= 0 &&
    y >= 0 &&
    w >= 0.1 &&
    h >= 0.1 &&
    x + w <= 2048 &&
    y + h <= 2048 &&
    (fill === 'none' || color(fill)) &&
    color(stroke) &&
    weight >= 0.01 &&
    weight <= 64
  );
}

export function validParts(parts: unknown): parts is Part[] {
  if (
    !Array.isArray(parts) ||
    !parts.length ||
    parts.length > maxParts ||
    !parts.every(validPart)
  ) {
    return false;
  }
  const { width, height } = bounds(parts);
  const size = Math.max(width, height);
  return Math.min(width, height) >= size / 100 && parts.every((part) => part[7] <= size / 4);
}

function validShape(shape: unknown): shape is LibraryShape {
  return (
    !!shape &&
    typeof shape === 'object' &&
    Object.keys(shape).length === 2 &&
    'name' in shape &&
    validName(shape.name) &&
    'parts' in shape &&
    validParts(shape.parts)
  );
}

export function parseLibrary(text: string): LibraryShape[] {
  if (text.length > maxBytes || new Blob([text]).size > maxBytes)
    throw new Error('Library too large');
  const data = JSON.parse(text);
  if (
    !data ||
    Object.keys(data).length !== 2 ||
    data.version !== 1 ||
    !Array.isArray(data.shapes) ||
    !data.shapes.length ||
    data.shapes.length > maxShapes ||
    !data.shapes.every(validShape)
  ) {
    throw new Error('Invalid shape library');
  }
  return data.shapes;
}

export function serializeLibrary(shapes: LibraryShape[]) {
  return JSON.stringify({ version: 1, shapes });
}

function shapeKey({ name, parts }: LibraryShape) {
  return JSON.stringify([name, parts]);
}

export function mergeLibrary(current: LibraryShape[], incoming: LibraryShape[]): LibraryShape[] {
  const merged = [...current];
  const seen = new Set(current.map(shapeKey));
  for (const shape of incoming) {
    if (!validShape(shape)) throw new Error('Invalid shape library');
    const key = shapeKey(shape);
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(shape);
  }
  return parseLibrary(serializeLibrary(merged));
}

export function loadLibrary(): LibraryShape[] {
  const text = localStorage.getItem(storageKey);
  return text === null ? [] : parseLibrary(text);
}

export function saveLibrary(shapes: LibraryShape[]) {
  if (!shapes.length) {
    localStorage.removeItem(storageKey);
    return;
  }
  const text = serializeLibrary(shapes);
  // Check the combined library before replacing the last known good copy.
  parseLibrary(text);
  localStorage.setItem(storageKey, text);
}
