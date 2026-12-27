import { Fragment, useLayoutEffect, useMemo, type ComponentProps } from 'react';
import { DefaultText, ReactEditor, useSlateStatic } from 'slate-react';
import type { ParagraphElement } from '@plait/common';
import { isSafeLink, parseMarkdown, type MarkdownNode } from './markdown';

export type MeasurePreview = (
  element: ParagraphElement,
  content: HTMLDivElement
) => void | (() => void);

// Plait clones the DOM for SVG/PNG export without the application's stylesheets.
// Keep the layout rules inline so exported blocks wrap at the measured size.
const block = { margin: 0, padding: 0, color: 'inherit', textAlign: 'inherit' } as const;
const headingSizes = ['1.7em', '1.5em', '1.3em', '1.2em', '1.1em', '1em'];
const list = { ...block, paddingInlineStart: '1.6em' };
const tableCell = {
  border: '1px solid currentColor',
  padding: '0.2em 0.4em',
  verticalAlign: 'top',
  overflowWrap: 'anywhere',
} as const;
const code = {
  fontFamily: 'ui-monospace, monospace',
  fontSize: '0.95em',
  borderRadius: '0.2em',
  background: 'color-mix(in srgb, currentColor 10%, transparent)',
};

function renderNodes(nodes: MarkdownNode[]) {
  return nodes.map((node, index) => (
    <Fragment key={index}>
      {node.type === 'paragraph' && nodes[index - 1]?.type === 'paragraph' && <br />}
      {renderNode(node)}
    </Fragment>
  ));
}

function renderNode(node: MarkdownNode): React.ReactNode {
  switch (node.type) {
    case 'text':
    case 'html':
      return node.value;
    case 'paragraph':
      return <p style={block}>{renderNodes(node.children)}</p>;
    case 'heading': {
      const Heading = `h${node.depth}` as const;
      return (
        <Heading
          style={{
            ...block,
            fontSize: headingSizes[node.depth - 1],
            lineHeight: 1.3,
            fontWeight: 'bold',
          }}
        >
          {renderNodes(node.children)}
        </Heading>
      );
    }
    case 'strong':
      return <strong>{renderNodes(node.children)}</strong>;
    case 'emphasis':
      return <em>{renderNodes(node.children)}</em>;
    case 'delete':
      return <del>{renderNodes(node.children)}</del>;
    case 'inlineCode':
      return <code style={code}>{node.value}</code>;
    case 'code':
      return (
        <pre style={{ ...block, whiteSpace: 'pre-wrap', font: 'inherit' }}>
          <code style={{ ...code, display: 'block' }}>{node.value}</code>
        </pre>
      );
    case 'blockquote':
      return (
        <blockquote
          style={{
            ...block,
            borderInlineStart: '0.18em solid currentColor',
            paddingInlineStart: '0.6em',
          }}
        >
          {renderNodes(node.children)}
        </blockquote>
      );
    case 'table': {
      const [head, ...body] = node.children.map((row, index) => {
        const Cell = index === 0 ? 'th' : 'td';
        return (
          <tr key={index}>
            {node.children[0].children.map((_, column) => (
              <Cell
                key={column}
                style={{ ...tableCell, textAlign: node.align?.[column] ?? 'left' }}
              >
                {renderNodes(row.children[column]?.children ?? [])}
              </Cell>
            ))}
          </tr>
        );
      });
      return (
        <table style={{ width: '100%', tableLayout: 'fixed', borderCollapse: 'collapse' }}>
          <thead>{head}</thead>
          <tbody>{body}</tbody>
        </table>
      );
    }
    case 'list':
      return node.ordered ? (
        <ol style={{ ...list, listStyle: 'decimal' }} start={node.start ?? 1}>
          {renderNodes(node.children)}
        </ol>
      ) : (
        <ul style={{ ...list, listStyle: 'disc' }}>{renderNodes(node.children)}</ul>
      );
    case 'listItem':
      if (node.checked == null) return <li>{renderNodes(node.children)}</li>;
      return (
        <li style={{ listStyle: 'none', position: 'relative' }}>
          <span
            role="checkbox"
            aria-checked={node.checked}
            aria-readonly="true"
            style={{ position: 'absolute', insetInlineStart: '-1.4em' }}
          >
            {node.checked ? '☑' : '☐'}
          </span>
          {renderNodes(node.children)}
        </li>
      );
    case 'footnoteReference':
      return (
        <sup style={{ fontSize: '0.8em', verticalAlign: 'super' }}>
          [{node.label ?? node.identifier}]
        </sup>
      );
    case 'footnoteDefinition':
      return (
        <div role="note" style={{ display: 'flex', gap: '0.4em', fontSize: '0.9em' }}>
          <strong>[{node.label ?? node.identifier}]</strong>
          <div>{renderNodes(node.children)}</div>
        </div>
      );
    case 'break':
      return <br />;
    case 'thematicBreak':
      return <hr style={{ ...block, border: 0, borderTop: '1px solid currentColor' }} />;
    case 'link':
      return isSafeLink(node.url) ? (
        <a
          href={node.url}
          style={{ color: 'inherit', textDecoration: 'underline', cursor: 'pointer' }}
          title={node.title ?? undefined}
          target="_blank"
          rel="noopener noreferrer"
        >
          {renderNodes(node.children)}
        </a>
      ) : (
        renderNodes(node.children)
      );
    case 'image':
    case 'imageReference':
      if (node.alt?.trim()) return node.alt;
      return node.type === 'image'
        ? node.title?.trim() || '[image]'
        : node.label || node.identifier;
    default:
      return 'children' in node ? renderNodes(node.children) : null;
  }
}

// Use Slate's own text attributes and ref so clicks and drag events can
// resolve the source leaf, even though the preview replaces its content.
export function MarkdownPreview({
  element,
  measure,
  ...props
}: ComponentProps<typeof DefaultText> & {
  element: ParagraphElement;
  measure: MeasurePreview;
}) {
  const editor = useSlateStatic();
  const preview = useMemo(() => parseMarkdown(element), [element]);
  useLayoutEffect(() => {
    if (preview) {
      const content = ReactEditor.toDOMNode(editor, preview.leaf) as HTMLDivElement;
      return measure(element, content);
    }
  }, [editor, element, measure, preview]);

  if (!preview) return <DefaultText {...props} />;
  const { leaf, nodes } = preview;
  return (
    <div
      {...props.attributes}
      className="plait-markdown"
      style={{ color: leaf.color, overflowWrap: 'anywhere', minHeight: 20, userSelect: 'none' }}
      plait-font-size={leaf['font-size']}
    >
      {renderNodes(nodes)}
    </div>
  );
}
