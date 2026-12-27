import { createMindElement } from '@plait/mind';
import { parseMarkdownToDrawnix } from '@plait-board/markdown-to-drawnix';
import { describe, expect, it } from 'vitest';
import { serializeMindMap } from './markdown';

describe('serializeMindMap', () => {
  it('exports current topics and includes collapsed descendants in order', () => {
    const root = parseMarkdownToDrawnix('# Plan\n\n- First\n  - Detail\n- Second');
    root.children[0].isCollapsed = true;
    root.children[0].children.push(createMindElement('新增', {}));

    expect(serializeMindMap(root)).toBe('# Plan\n\n- First\n  - Detail\n  - 新增\n- Second\n');
  });

  it('round-trips literal Markdown and line breaks without adding nodes', () => {
    const root = createMindElement('A * B', {});
    const topics = ['1. example', '[label](url)', '- item', 'one\n# two', '<tag>', 'C:\\tmp'];
    root.children = topics.map((text) => createMindElement(text, {}));

    const parsed = parseMarkdownToDrawnix(serializeMindMap(root));
    expect(parsed.data.topic).toEqual(root.data.topic);
    expect(parsed.children.map((child) => child.data.topic)).toEqual(
      root.children.map((child) => child.data.topic)
    );
  });
});
