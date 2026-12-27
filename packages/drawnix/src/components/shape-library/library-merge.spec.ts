import { afterEach, describe, expect, it } from 'vitest';
import {
  LibraryShape,
  loadLibrary,
  maxParts,
  mergeLibrary,
  parseLibrary,
  Part,
  saveLibrary,
  serializeLibrary,
  storageKey,
} from './library';

function sign(name: string): LibraryShape {
  return { name, parts: [['diamond', 5, 8, 80, 60, '#89C7FF', '#263958', 2]] };
}

afterEach(() => localStorage.removeItem(storageKey));

describe('mergeLibrary', () => {
  it('allows a full library to be imported again but rejects one new shape', () => {
    const current = Array.from({ length: 48 }, (_, i) => sign(`Sign ${i}`));
    const incoming = parseLibrary(serializeLibrary(current));
    expect(mergeLibrary(current, incoming)).toEqual(current);
    expect(() => mergeLibrary(current, [incoming[0], sign('New')])).toThrow(
      'Invalid shape library'
    );
    expect(current).toEqual(incoming);
  });

  it('keeps existing copies and appends distinct names and drawings in import order', () => {
    const original = sign('Sign');
    const variant = sign('Sign');
    variant.parts[0][5] = '#FFCA61';
    const renamed = sign('Other');
    const duplicate = { parts: sign('Sign').parts, name: 'Sign' };
    const merged = mergeLibrary([original, original], [duplicate, variant, renamed, variant]);
    expect(merged).toEqual([original, original, variant, renamed]);
  });

  it('rejects invalid entries even when their name and parts match an existing shape', () => {
    const invalid = { ...sign('Sign'), extra: true };
    const current = [sign('Sign')];
    expect(() => mergeLibrary(current, [sign('New'), invalid])).toThrow('Invalid shape library');
    expect(current).toEqual([sign('Sign')]);
  });

  it('rejects a combined library over the byte limit without replacing saved shapes', () => {
    const part: Part = [
      'rectangle',
      Math.PI,
      Math.PI,
      100 / 3,
      100 / 3,
      '#89C7FFFF',
      '#263958FF',
      Math.PI,
    ];
    const shapes = Array.from({ length: 48 }, (_, i) => ({
      name: `Sign ${i}`,
      parts: Array(maxParts).fill(part),
    }));
    const current = shapes.slice(0, 24);
    saveLibrary(current);
    const incoming = parseLibrary(serializeLibrary(shapes.slice(24)));
    expect(() => mergeLibrary(current, incoming)).toThrow('Library too large');
    expect(loadLibrary()).toEqual(current);
  });

  it('round-trips independent copies of both inputs through storage', () => {
    const current = [sign('First')];
    const incoming = [sign('First'), sign('Second')];
    const merged = mergeLibrary(current, incoming);
    saveLibrary(merged);
    expect(loadLibrary()).toEqual([sign('First'), sign('Second')]);

    merged[0].parts[0][1] = 10;
    merged[1].parts[0][1] = 20;
    expect(current).toEqual([sign('First')]);
    expect(incoming).toEqual([sign('First'), sign('Second')]);
  });
});
