import { fromMarkdown, type Options } from 'mdast-util-from-markdown';
import { gfmFromMarkdown } from 'mdast-util-gfm';
import { gfm } from 'micromark-extension-gfm';
import { Text } from 'slate';
import type { ParagraphElement } from '@plait/common';

export type MarkdownNode = ReturnType<typeof fromMarkdown>['children'][number];

const markdownOptions: Options = {
  extensions: [gfm()],
  mdastExtensions: gfmFromMarkdown(),
};

const markdownHint =
  /[#*_~`[<>\\+\-=|@]|https?:\/\/|www\.| {2}[\r\n]|^ {4}|^ {0,3}(?:\t|\d+[.)])/im;

export function parseMarkdown(element: ParagraphElement) {
  const [leaf] = element.children;
  // Preserve Slate links, marks and runs of different styles as native rich text.
  if (
    element.children.length !== 1 ||
    !Text.isText(leaf) ||
    Object.keys(leaf).some((key) => !['text', 'color', 'font-size'].includes(key))
  )
    return;
  const source = leaf.text;
  if (!source || !markdownHint.test(source)) return;

  const root = fromMarkdown(source, markdownOptions);
  const definitions = new Map(
    root.children
      .filter((node) => node.type === 'definition')
      .map((node) => [node.identifier, node])
  );
  let formatted = /\\[!-/:-@[-`{-~]/.test(source);
  function prepare(nodes: MarkdownNode[]) {
    nodes.forEach((node, index) => {
      if (node.type === 'linkReference') {
        const target = definitions.get(node.identifier);
        if (target) {
          nodes[index] = {
            type: 'link',
            url: target.url,
            title: target.title,
            children: node.children,
          };
        }
      }
      if ('children' in node) prepare(node.children);
      if (!['paragraph', 'text', 'html', 'definition'].includes(node.type)) formatted = true;
    });
  }
  prepare(root.children);
  if (formatted) return { nodes: root.children, leaf };
}

export function isSafeLink(url: string) {
  if (!/^(?:https?:\/\/|mailto:)[^\s/\\]/i.test(url) || /[\s\\\p{Cc}]/u.test(url)) return false;
  try {
    const { protocol } = new URL(url);
    return protocol === 'https:' || protocol === 'http:' || protocol === 'mailto:';
  } catch {
    return false;
  }
}
