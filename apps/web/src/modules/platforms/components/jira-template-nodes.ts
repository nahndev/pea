import { CodeHighlightNode, CodeNode } from '@lexical/code-core';
import { ListItemNode, ListNode } from '@lexical/list';
import {
  $convertFromMarkdownString,
  BOLD_ITALIC_STAR,
  BOLD_STAR,
  CODE,
  HEADING,
  INLINE_CODE,
  ITALIC_STAR,
  ORDERED_LIST,
  QUOTE,
  STRIKETHROUGH,
  type Transformer,
  UNORDERED_LIST,
} from '@lexical/markdown';
import { HeadingNode, QuoteNode } from '@lexical/rich-text';
import { $getRoot, createEditor, type SerializedEditorState, type TextNode } from 'lexical';
import { $replacePlaceholderToken, TemplatePlaceholderNode } from './template-placeholder-node';

export const TEMPLATE_NODES = [HeadingNode, QuoteNode, ListNode, ListItemNode, CodeNode, CodeHighlightNode, TemplatePlaceholderNode];

/** Markdown shortcuts while typing, and the import of Markdown templates */
export const TEMPLATE_MARKDOWN_TRANSFORMERS: Transformer[] = [
  HEADING,
  QUOTE,
  CODE,
  UNORDERED_LIST,
  ORDERED_LIST,
  BOLD_ITALIC_STAR,
  BOLD_STAR,
  ITALIC_STAR,
  STRIKETHROUGH,
  INLINE_CODE,
];

/** The editor JSON of a rich text description; null for the Markdown text of older templates */
export const parseTemplateState = (description: string): SerializedEditorState | null => {
  try {
    const state: unknown = JSON.parse(description);
    return typeof state === 'object' && state !== null && (state as SerializedEditorState).root?.type === 'root' ? (state as SerializedEditorState) : null;
  } catch {
    return null;
  }
};

/** Markdown with `{{placeholder}}` tokens into the root */
export const $importMarkdownTemplate = (markdown: string): void => {
  $convertFromMarkdownString(markdown, TEMPLATE_MARKDOWN_TRANSFORMERS);
  for (const node of $getRoot().getAllTextNodes()) {
    let rest: TextNode | null = node;
    while (rest) rest = $replacePlaceholderToken(rest);
  }
};

export const createTemplateEditor = () =>
  createEditor({
    namespace: 'jira-template',
    nodes: TEMPLATE_NODES,
    onError: (error) => {
      throw error;
    },
  });
