import type { MindElement } from '@plait/mind';
import { Node } from 'slate';

const topicText = (node: MindElement) =>
  Node.string(node.data.topic)
    .replace(/[\\`*_[\]<>#&~|]/g, '\\$&')
    .replace(/^([+-])/, '\\$1')
    .replace(/^(\d+)([.)])(?=\s|$)/, '$1\\$2')
    .replace(/\r\n?|\n/g, '&#10;');

export const serializeMindMap = (root: MindElement) => {
  const lines = [`# ${topicText(root)}`, ''];
  const appendChildren = (node: MindElement, indent: string) => {
    for (const child of node.children) {
      lines.push(`${indent}- ${topicText(child)}`);
      appendChildren(child, indent + '  ');
    }
  };
  appendChildren(root, '');
  return lines.join('\n') + '\n';
};
