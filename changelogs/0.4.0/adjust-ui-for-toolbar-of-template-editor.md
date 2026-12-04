# Adjust UI for toolbar of template-editor

## Currently

- The Jira template description ([rich-template-field.tsx](../../apps/web/src/modules/platforms/components/rich-template-field.tsx)) has a formatting toolbar ([rich-template-toolbar.tsx](../../apps/web/src/modules/platforms/components/rich-template-toolbar.tsx)) above the content, with no border (`flex flex-wrap items-center gap-1 px-2 pt-2`).
- From left to right:
  - Block type: shadcn `Select` (`size="sm"`, `w-36`) with `Text`, `Heading 1`–`3`, `Quote`, `Code block`, `Bulleted list`, `Numbered list` (`TemplateBlockType`); lists are in the same select, not separate buttons
  - Vertical `Separator`
  - Text formats: 5 icon buttons (`Button` `size="icon-sm"`, `ghost` / `soft` when active, `aria-pressed`): Bold, Italic, Underline, Strikethrough, Inline code
  - Text color: shadcn `Select` (`w-32`) with `Default` + 7 Jira colors (`JIRA_TEXT_COLORS`) shown as a swatch and a name
  - Vertical `Separator`
  - Undo / Redo icon buttons (disabled when nothing to undo / redo)
- No toolbar button inserts a placeholder; the only way is typing `@` in the content.
- Shortcuts appear only in the button `title` (e.g. `Bold (Ctrl+B)`); no shadcn `Tooltip`.
- The two selects have fixed widths and the bar wraps on narrow screens (`flex-wrap`), so groups can split across lines.
- The toolbar state (formats, color, block type) follows the selection through `registerUpdateListener`.

## Acceptance Criteria

- [x] Template editor toolbar should apply design
- [x] Layout when normal edit : ![alt text](image-1.png)
- [x] Layout when click on AI button: ![alt text](image.png)
- [x] When click on AI, should show overlay and readonly for content

## Solutions

- [x] [rich-template-toolbar.tsx](../../apps/web/src/modules/platforms/components/rich-template-toolbar.tsx): a `rounded-full bg-primary-soft` pill (scrolls instead of wrapping): borderless block type select, separator, round format buttons, separator, borderless color select with round swatches, and a solid `AI` button on the right. Undo / Redo buttons are dropped (Ctrl+Z / Ctrl+Shift+Z still work); the state is read on mount too, since the toolbar remounts after AI mode.
- [x] [template-ai-bar.tsx](../../apps/web/src/modules/platforms/components/template-ai-bar.tsx): replaces the toolbar in AI mode: `Ready to help` status pill and an `Ask AI to edit this template` input with Send (disabled while empty) and Close (also Esc). It calls `editor.setEditable(false)` while mounted. Sending does nothing yet; the AI backend is [integrate-ai-for-project.md](./integrate-ai-for-project.md).
- [x] [rich-template-field.tsx](../../apps/web/src/modules/platforms/components/rich-template-field.tsx): owns `isAiOpen` and covers the content with a `bg-background/60` overlay while it is open.
