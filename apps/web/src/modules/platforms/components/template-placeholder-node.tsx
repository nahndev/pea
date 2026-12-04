'use client';

import { useLexicalNodeSelection } from '@lexical/react/useLexicalNodeSelection';
import { Badge } from '@tomato/ui';
import {
  $applyNodeReplacement,
  $isTextNode,
  $createLineBreakNode,
  $createTextNode,
  DecoratorNode,
  type ElementNode,
  type LexicalNode,
  type NodeKey,
  type SerializedLexicalNode,
  type Spread,
  type TextNode,
} from 'lexical';
import type { JSX } from 'react';
import { ISSUE_TEMPLATE_PLACEHOLDER_OPTIONS } from '../platforms.constants';
import { usePlaceholderExample } from './template-schema-context';

export type SerializedTemplatePlaceholderNode = Spread<{ placeholder: string }, SerializedLexicalNode>;

const TOKEN = /\{\{\s*(\w+)\s*\}\}/g;

const labelOf = (placeholder: string) => ISSUE_TEMPLATE_PLACEHOLDER_OPTIONS.find(({ value }) => value === placeholder)?.label;

export const isKnownPlaceholder = (placeholder: string) => labelOf(placeholder) !== undefined;

function PlaceholderChip({ placeholder, nodeKey }: { placeholder: string; nodeKey: NodeKey }) {
  const [isSelected] = useLexicalNodeSelection(nodeKey);
  const example = usePlaceholderExample()(placeholder);
  return (
    <Badge
      variant="soft"
      intent="neutral"
      className="mx-0.5 bg-inset align-baseline text-muted-foreground data-[selected=true]:outline-2 data-[selected=true]:outline-(--c-focus)"
      data-selected={isSelected}
      title={example ? `{{${placeholder}}}, e.g. ${example}` : `{{${placeholder}}}`}
    >
      {labelOf(placeholder) ?? placeholder}
    </Badge>
  );
}

/** A `{{placeholder}}` of a Jira template, shown as one block */
export class TemplatePlaceholderNode extends DecoratorNode<JSX.Element> {
  __placeholder: string;

  static getType(): string {
    return 'template-placeholder';
  }

  static clone(node: TemplatePlaceholderNode): TemplatePlaceholderNode {
    return new TemplatePlaceholderNode(node.__placeholder, node.__key);
  }

  static importJSON({ placeholder }: SerializedTemplatePlaceholderNode): TemplatePlaceholderNode {
    return $createTemplatePlaceholderNode(placeholder);
  }

  constructor(placeholder: string, key?: NodeKey) {
    super(key);
    this.__placeholder = placeholder;
  }

  getPlaceholder(): string {
    return this.getLatest().__placeholder;
  }

  exportJSON(): SerializedTemplatePlaceholderNode {
    return { ...super.exportJSON(), placeholder: this.__placeholder };
  }

  createDOM(): HTMLElement {
    return document.createElement('span');
  }

  updateDOM(): false {
    return false;
  }

  isInline(): true {
    return true;
  }

  getTextContent(): string {
    return `{{${this.__placeholder}}}`;
  }

  decorate(): JSX.Element {
    return <PlaceholderChip placeholder={this.__placeholder} nodeKey={this.__key} />;
  }
}

export const $createTemplatePlaceholderNode = (placeholder: string): TemplatePlaceholderNode =>
  $applyNodeReplacement(new TemplatePlaceholderNode(placeholder));

export const $isTemplatePlaceholderNode = (node: LexicalNode | null | undefined): node is TemplatePlaceholderNode => node instanceof TemplatePlaceholderNode;

/** First known `{{placeholder}}` of `text` */
export const findPlaceholderToken = (text: string): { start: number; end: number; placeholder: string } | null => {
  for (const match of text.matchAll(TOKEN)) {
    if (isKnownPlaceholder(match[1])) return { start: match.index, end: match.index + match[0].length, placeholder: match[1] };
  }
  return null;
};

/** Replaces the first known `{{placeholder}}` of a text node with a block; returns the text after it */
export const $replacePlaceholderToken = (node: TextNode): TextNode | null => {
  const token = findPlaceholderToken(node.getTextContent());
  if (!token) return null;
  const parts = node.splitText(token.start, token.end);
  const target = parts[token.start === 0 ? 0 : 1];
  const next = target.getNextSibling();
  target.replace($createTemplatePlaceholderNode(token.placeholder));
  return $isTextNode(next) ? next : null;
};

/** Template text to text, line break and placeholder nodes */
export const $appendTemplateText = (parent: ElementNode, text: string): void => {
  text.split('\n').forEach((line, index) => {
    if (index > 0) parent.append($createLineBreakNode());
    let rest = line;
    for (let token = findPlaceholderToken(rest); token; token = findPlaceholderToken(rest)) {
      if (token.start > 0) parent.append($createTextNode(rest.slice(0, token.start)));
      parent.append($createTemplatePlaceholderNode(token.placeholder));
      rest = rest.slice(token.end);
    }
    if (rest) parent.append($createTextNode(rest));
  });
};
