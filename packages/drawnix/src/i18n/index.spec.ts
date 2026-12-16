import { describe, expect, it } from 'vitest';
import { detectLanguage, i18nInsidePlaitHook, setBoardLanguage } from './index';

describe('i18nInsidePlaitHook', () => {
  it('resolves language dynamically for a board instance', () => {
    const board = {};
    const i18n = i18nInsidePlaitHook(board);

    expect(i18n.language).toBe(detectLanguage());

    setBoardLanguage(board, 'en');

    expect(i18n.language).toBe('en');
    expect(i18n.t('general.delete')).toBe('Delete');
  });

  it('keeps the returned t() up-to-date even if the language is set after initialization', () => {
    const board = {};
    const { t } = i18nInsidePlaitHook(board);

    setBoardLanguage(board, 'en');

    expect(t('general.delete')).toBe('Delete');
  });
});

describe('detectLanguage', () => {
  it('matches an exact supported tag', () => {
    expect(detectLanguage(['pt-BR'])).toBe('pt-BR');
    expect(detectLanguage(['zh-CN'])).toBe('zh');
  });

  it('falls back to the primary subtag', () => {
    expect(detectLanguage(['pt-PT'])).toBe('pt-BR');
    expect(detectLanguage(['en-US'])).toBe('en');
    expect(detectLanguage(['ru-RU'])).toBe('ru');
  });

  it('walks the preference list in order', () => {
    expect(detectLanguage(['fr-FR', 'vi-VN'])).toBe('vi');
  });

  it('defaults to English for unsupported languages', () => {
    expect(detectLanguage(['fr-FR', 'de-DE'])).toBe('en');
    expect(detectLanguage([])).toBe('en');
  });
});
