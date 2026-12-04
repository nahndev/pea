'use client';

import { $createCodeNode, $isCodeNode } from '@lexical/code-core';
import { INSERT_ORDERED_LIST_COMMAND, INSERT_UNORDERED_LIST_COMMAND, ListNode, REMOVE_LIST_COMMAND } from '@lexical/list';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $createHeadingNode, $createQuoteNode, $isHeadingNode, $isQuoteNode } from '@lexical/rich-text';
import { $getSelectionStyleValueForProperty, $patchStyleText, $setBlocksType } from '@lexical/selection';
import { $getNearestNodeOfType, mergeRegister } from '@lexical/utils';
import { Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Separator } from '@tomato/ui';
import {
  $createParagraphNode,
  $getSelection,
  $isRangeSelection,
  $isRootNode,
  CAN_REDO_COMMAND,
  CAN_UNDO_COMMAND,
  COMMAND_PRIORITY_LOW,
  FORMAT_TEXT_COMMAND,
  type LexicalNode,
  REDO_COMMAND,
  type TextFormatType,
  UNDO_COMMAND,
} from 'lexical';
import { BoldIcon, CodeIcon, ItalicIcon, Redo2Icon, StrikethroughIcon, UnderlineIcon, Undo2Icon, type LucideIcon } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { DEFAULT_TEXT_COLOR_OPTION, JIRA_TEXT_COLORS, TEMPLATE_BLOCK_TYPE_LABEL, TemplateBlockType } from '../platforms.constants';

const TEXT_FORMATS: { format: TextFormatType; label: string; icon: LucideIcon }[] = [
  { format: 'bold', label: 'Bold (Ctrl+B)', icon: BoldIcon },
  { format: 'italic', label: 'Italic (Ctrl+I)', icon: ItalicIcon },
  { format: 'underline', label: 'Underline (Ctrl+U)', icon: UnderlineIcon },
  { format: 'strikethrough', label: 'Strikethrough', icon: StrikethroughIcon },
  { format: 'code', label: 'Inline code', icon: CodeIcon },
];

const isList = (type: TemplateBlockType) => type === TemplateBlockType.BULLET || type === TemplateBlockType.NUMBER;

const $blockTypeOf = (node: LexicalNode): TemplateBlockType => {
  const list = $getNearestNodeOfType(node, ListNode);
  if (list) return list.getListType() === 'number' ? TemplateBlockType.NUMBER : TemplateBlockType.BULLET;
  const block = $isRootNode(node) ? null : node.getTopLevelElement();
  if ($isHeadingNode(block)) {
    const tag = block.getTag();
    return tag === 'h1' || tag === 'h2' || tag === 'h3' ? tag : TemplateBlockType.H3;
  }
  if ($isQuoteNode(block)) return TemplateBlockType.QUOTE;
  if ($isCodeNode(block)) return TemplateBlockType.CODE;
  return TemplateBlockType.PARAGRAPH;
};

const createBlock = (type: TemplateBlockType) => {
  switch (type) {
    case TemplateBlockType.H1:
    case TemplateBlockType.H2:
    case TemplateBlockType.H3:
      return $createHeadingNode(type);
    case TemplateBlockType.QUOTE:
      return $createQuoteNode();
    case TemplateBlockType.CODE:
      return $createCodeNode();
    default:
      return $createParagraphNode();
  }
};

function ToolbarButton({ label, isActive, isDisabled, onClick, children }: { label: string; isActive?: boolean; isDisabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <Button
      type="button"
      size="icon-sm"
      variant={isActive ? 'soft' : 'ghost'}
      intent="neutral"
      aria-label={label}
      aria-pressed={isActive}
      title={label}
      disabled={isDisabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

/** Block type, text formats and color of the rich text template */
export function RichTemplateToolbar() {
  const [editor] = useLexicalComposerContext();
  const [formats, setFormats] = useState<TextFormatType[]>([]);
  const [color, setColor] = useState('');
  const [blockType, setBlockType] = useState<TemplateBlockType>(TemplateBlockType.PARAGRAPH);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const $refresh = useCallback(() => {
    const selection = $getSelection();
    if (!$isRangeSelection(selection)) return;
    setFormats(TEXT_FORMATS.map(({ format }) => format).filter((format) => selection.hasFormat(format)));
    setColor($getSelectionStyleValueForProperty(selection, 'color', ''));
    setBlockType($blockTypeOf(selection.anchor.getNode()));
  }, []);

  useEffect(
    () =>
      mergeRegister(
        editor.registerUpdateListener(({ editorState }) => editorState.read($refresh)),
        editor.registerCommand(
          CAN_UNDO_COMMAND,
          (payload) => {
            setCanUndo(payload);
            return false;
          },
          COMMAND_PRIORITY_LOW,
        ),
        editor.registerCommand(
          CAN_REDO_COMMAND,
          (payload) => {
            setCanRedo(payload);
            return false;
          },
          COMMAND_PRIORITY_LOW,
        ),
      ),
    [editor, $refresh],
  );

  const changeBlock = (value: string) => {
    const type = value as TemplateBlockType;
    if (type === blockType) return;
    if (isList(blockType)) editor.dispatchCommand(REMOVE_LIST_COMMAND, undefined);
    if (type === TemplateBlockType.BULLET) editor.dispatchCommand(INSERT_UNORDERED_LIST_COMMAND, undefined);
    else if (type === TemplateBlockType.NUMBER) editor.dispatchCommand(INSERT_ORDERED_LIST_COMMAND, undefined);
    else {
      editor.update(() => {
        const selection = $getSelection();
        if ($isRangeSelection(selection)) $setBlocksType(selection, () => createBlock(type));
      });
    }
    editor.focus();
  };

  const changeColor = (value: string) => {
    editor.update(() => {
      const selection = $getSelection();
      if (selection) $patchStyleText(selection, { color: value === DEFAULT_TEXT_COLOR_OPTION ? null : value });
    });
    editor.focus();
  };

  return (
    <div role="toolbar" aria-label="Formatting" className="flex flex-wrap items-center gap-1 px-2 pt-2">
      <Select value={blockType} onValueChange={changeBlock}>
        <SelectTrigger size="sm" className="w-36" aria-label="Block type">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Object.values(TemplateBlockType).map((type) => (
            <SelectItem key={type} value={type}>
              {TEMPLATE_BLOCK_TYPE_LABEL[type]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Separator orientation="vertical" className="mx-1 h-5" />
      {TEXT_FORMATS.map(({ format, label, icon: Icon }) => (
        <ToolbarButton key={format} label={label} isActive={formats.includes(format)} onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, format)}>
          <Icon />
        </ToolbarButton>
      ))}
      <Select value={color || DEFAULT_TEXT_COLOR_OPTION} onValueChange={changeColor}>
        <SelectTrigger size="sm" className="w-32" aria-label="Text color">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={DEFAULT_TEXT_COLOR_OPTION}>
            <span aria-hidden className="size-3 rounded-sm border" />
            Default
          </SelectItem>
          {JIRA_TEXT_COLORS.map(({ label, value }) => (
            <SelectItem key={value} value={value}>
              <span aria-hidden className="size-3 rounded-sm" style={{ backgroundColor: value }} />
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Separator orientation="vertical" className="mx-1 h-5" />
      <ToolbarButton label="Undo (Ctrl+Z)" isDisabled={!canUndo} onClick={() => editor.dispatchCommand(UNDO_COMMAND, undefined)}>
        <Undo2Icon />
      </ToolbarButton>
      <ToolbarButton label="Redo (Ctrl+Shift+Z)" isDisabled={!canRedo} onClick={() => editor.dispatchCommand(REDO_COMMAND, undefined)}>
        <Redo2Icon />
      </ToolbarButton>
    </div>
  );
}
