import { describe, expect, it } from 'vitest';
import { getBaseNameFromFileName, resolveSaveFileBaseName } from './json';

describe('drawnix file names', () => {
  it('strips the .drawnix extension case-insensitively', () => {
    expect(getBaseNameFromFileName('roadmap.drawnix')).toBe('roadmap');
    expect(getBaseNameFromFileName('Roadmap.DRAWNIX')).toBe('Roadmap');
  });

  it('falls back to the basename when the extension is not .drawnix', () => {
    expect(getBaseNameFromFileName('notes.json')).toBe('notes');
  });

  it('reuses the opened file name instead of a timestamp when available', () => {
    expect(resolveSaveFileBaseName('roadmap')).toBe('roadmap');
  });

  it('generates a numeric timestamp name only when no file name is known', () => {
    expect(resolveSaveFileBaseName(null)).toMatch(/^\d{10,}$/);
    expect(resolveSaveFileBaseName('   ')).toMatch(/^\d{10,}$/);
  });
});
