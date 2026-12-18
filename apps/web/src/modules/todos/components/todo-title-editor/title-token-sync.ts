import {
  $createRangeSelection,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  $setSelection,
  type ElementNode,
  type LexicalNode,
  type PointType,
} from 'lexical';
import { findTitleTokens } from '../../todo-title';
import { TitleTokenKind } from '../../todos.constants';
import { $createTagTokenNode, $isTagTokenNode } from './tag-token-node';
import { $createTimeTokenNode, $isTimeTokenNode } from './time-token-node';

export const SYNC_TAG = 'title-token-sync';

interface Segment {
  text: string;
  /** `null` for plain text */
  kind: TitleTokenKind | null;
}

export const toSegments = (text: string): Segment[] => {
  const segments: Segment[] = [];
  let cursor = 0;
  for (const { start, end, kind } of findTitleTokens(text)) {
    if (start > cursor) segments.push({ text: text.slice(cursor, start), kind: null });
    segments.push({ text: text.slice(start, end), kind });
    cursor = end;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), kind: null });
  return segments;
};

const $kindOf = (node: LexicalNode): TitleTokenKind | null => {
  if ($isTagTokenNode(node)) return TitleTokenKind.TAG;
  return $isTimeTokenNode(node) ? TitleTokenKind.TIME : null;
};

const $createSegmentNode = ({ text, kind }: Segment) => {
  if (kind === TitleTokenKind.TAG) return $createTagTokenNode(text);
  return kind === TitleTokenKind.TIME ? $createTimeTokenNode(text) : $createTextNode(text);
};

const $getParagraph = () => {
  const paragraph = $getRoot().getFirstChild();
  return $isElementNode(paragraph) ? paragraph : null;
};

const $toTextOffset = (paragraph: ElementNode, point: PointType) => {
  const children = paragraph.getChildren();
  const node = point.getNode();
  const index = node.is(paragraph) ? point.offset : children.findIndex((child) => child.is(node));
  const before = children.slice(0, index).reduce((size, child) => size + child.getTextContentSize(), 0);
  return node.is(paragraph) ? before : before + point.offset;
};

const $isInSync = (paragraph: ElementNode, segments: Segment[]) => {
  const children = paragraph.getChildren();
  return children.length === segments.length && children.every((child, index) => child.getTextContent() === segments[index].text && $kindOf(child) === segments[index].kind);
};

const $selectTextOffsets = (paragraph: ElementNode, anchor: number, focus: number) => {
  const children = paragraph.getChildren();
  const toPoint = (offset: number) => {
    let remaining = offset;
    for (const child of children) {
      const size = child.getTextContentSize();
      if (remaining <= size) return { key: child.getKey(), offset: remaining };
      remaining -= size;
    }
    return { key: paragraph.getKey(), offset: children.length };
  };
  const selection = $createRangeSelection();
  const anchorPoint = toPoint(anchor);
  const focusPoint = toPoint(focus);
  selection.anchor.set(anchorPoint.key, anchorPoint.offset, anchorPoint.key === paragraph.getKey() ? 'element' : 'text');
  selection.focus.set(focusPoint.key, focusPoint.offset, focusPoint.key === paragraph.getKey() ? 'element' : 'text');
  $setSelection(selection);
};

/** Splits the line into plain text, time and tag nodes, keeping the caret */
export function $syncTitleTokens() {
  const paragraph = $getParagraph();
  if (!paragraph) return;

  const segments = toSegments(paragraph.getTextContent().replace(/\n/g, ' '));
  if ($isInSync(paragraph, segments)) return;

  const selection = $getSelection();
  const offsets = $isRangeSelection(selection) ? [$toTextOffset(paragraph, selection.anchor), $toTextOffset(paragraph, selection.focus)] : null;

  paragraph.clear();
  paragraph.append(...segments.map($createSegmentNode));
  if (offsets) $selectTextOffsets(paragraph, offsets[0], offsets[1]);
}
