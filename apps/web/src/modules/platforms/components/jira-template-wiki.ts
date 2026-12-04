import { $isCodeNode } from '@lexical/code-core';
import { $isListItemNode, $isListNode, type ListNode } from '@lexical/list';
import { $isHeadingNode, $isQuoteNode } from '@lexical/rich-text';
import { IssueTemplatePlaceholder } from '@tomato/constants';
import { $getRoot, $isElementNode, $isLineBreakNode, $isTextNode, getStyleObjectFromCSS, type LexicalNode } from 'lexical';
import { createTemplateEditor, parseTemplateState } from './jira-template-nodes';
import { $isTemplatePlaceholderNode } from './template-placeholder-node';

type Values = Readonly<Record<string, string>>;

/** Link, macro, table and text effect syntax in Jira wiki */
const SPECIAL_CHARS = /[\\*_{}[\]|]/g;

/** A hex or named color; anything else is dropped */
const COLOR = /^(#[0-9a-f]{3,8}|[a-z]+)$/i;

const escapeWiki = (text: string) => text.replace(SPECIAL_CHARS, '\\$&');

/** Jira needs the markers next to the text, so spaces stay outside */
const wrap = (text: string, open: string, close = open) => {
  const [, before, inner, after] = /^(\s*)([\s\S]*?)(\s*)$/.exec(text)!;
  return inner ? `${before}${open}${inner}${close}${after}` : text;
};

const $placeholderToWiki = (key: string, values: Values, isRaw: boolean): string => {
  if (!Object.hasOwn(values, key)) return `{{${key}}}`;
  const value = values[key];
  if (isRaw) return value;
  if (key === IssueTemplatePlaceholder.URL) return value ? `[${value}]` : '';
  return escapeWiki(value);
};

const $inlineToWiki = (node: LexicalNode, values: Values): string => {
  if ($isTemplatePlaceholderNode(node)) return $placeholderToWiki(node.getPlaceholder(), values, false);
  if ($isLineBreakNode(node)) return '\n';
  if ($isTextNode(node)) {
    let text = escapeWiki(node.getTextContent());
    if (node.hasFormat('code')) text = wrap(text, '{{', '}}');
    if (node.hasFormat('bold')) text = wrap(text, '*');
    if (node.hasFormat('italic')) text = wrap(text, '_');
    if (node.hasFormat('underline')) text = wrap(text, '+');
    if (node.hasFormat('strikethrough')) text = wrap(text, '-');
    const { color } = getStyleObjectFromCSS(node.getStyle());
    if (color && COLOR.test(color)) text = wrap(text, `{color:${color}}`, '{color}');
    return text;
  }
  if ($isElementNode(node)) return node.getChildren().map((child) => $inlineToWiki(child, values)).join('');
  return escapeWiki(node.getTextContent());
};

const $listToWiki = (list: ListNode, prefix: string, values: Values): string[] => {
  const marker = `${prefix}${list.getListType() === 'number' ? '#' : '*'}`;
  return list.getChildren().flatMap((item) => {
    if (!$isListItemNode(item)) return [];
    const children = item.getChildren();
    const text = children
      .filter((child) => !$isListNode(child))
      .map((child) => $inlineToWiki(child, values))
      .join('');
    const nested = children.filter($isListNode).flatMap((child) => $listToWiki(child, marker, values));
    return text ? [`${marker} ${text}`, ...nested] : nested;
  });
};

const $blockToWiki = (node: LexicalNode, values: Values): string => {
  if ($isHeadingNode(node)) return `${node.getTag()}. ${$inlineToWiki(node, values)}`;
  if ($isQuoteNode(node)) return `{quote}${$inlineToWiki(node, values)}{quote}`;
  if ($isListNode(node)) return $listToWiki(node, '', values).join('\n');
  if ($isCodeNode(node)) {
    const code = node
      .getChildren()
      .map((child) => ($isTemplatePlaceholderNode(child) ? $placeholderToWiki(child.getPlaceholder(), values, true) : child.getTextContent()))
      .join('');
    return `{noformat}\n${code}\n{noformat}`;
  }
  return $inlineToWiki(node, values);
};

/** Jira wiki markup of a rich text template with the placeholders filled; null for a Markdown template */
export const jiraTemplateToWiki = (description: string, values: Values): string | null => {
  const state = parseTemplateState(description);
  if (!state) return null;
  return createTemplateEditor()
    .parseEditorState(state)
    .read(() =>
      $getRoot()
        .getChildren()
        .map((block) => $blockToWiki(block, values))
        .filter((block) => block.trim() !== '')
        .join('\n\n'),
    );
};
