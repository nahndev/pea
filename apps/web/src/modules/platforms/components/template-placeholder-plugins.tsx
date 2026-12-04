'use client';

import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { LexicalTypeaheadMenuPlugin, MenuOption, type MenuRenderFn, useBasicTypeaheadTriggerMatch } from '@lexical/react/LexicalTypeaheadMenuPlugin';
import { mergeRegister } from '@lexical/utils';
import { $createTextNode, $insertNodes, COMMAND_PRIORITY_CRITICAL, COMMAND_PRIORITY_LOW, KEY_ENTER_COMMAND, LineBreakNode, TextNode } from 'lexical';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ISSUE_TEMPLATE_PLACEHOLDER_OPTIONS } from '../platforms.constants';
import { $createTemplatePlaceholderNode, $replacePlaceholderToken } from './template-placeholder-node';
import { usePlaceholderExample } from './template-schema-context';

type PlaceholderOption = (typeof ISSUE_TEMPLATE_PLACEHOLDER_OPTIONS)[number];

class PlaceholderMenuOption extends MenuOption {
  readonly option: PlaceholderOption;

  constructor(option: PlaceholderOption) {
    super(option.value);
    this.option = option;
  }
}

const matches = ({ value, label }: PlaceholderOption, query: string) => {
  const text = query.toLowerCase();
  return value.toLowerCase().includes(text) || label.toLowerCase().includes(text);
};

const menuRenderer =
  (exampleOf: (placeholder: string) => string | undefined): MenuRenderFn<PlaceholderMenuOption> =>
  (anchorRef, { selectedIndex, selectOptionAndCleanUp, setHighlightedIndex, options }) =>
  anchorRef.current && options.length > 0
    ? createPortal(
        <div role="listbox" aria-label="Fields" className="absolute top-full mt-1 w-96 rounded-md border bg-card p-1 text-foreground shadow-popover">
          {options.map((menuOption, index) => (
            <div
              key={menuOption.key}
              id={`typeahead-item-${index}`}
              ref={(element) => menuOption.setRefElement(element)}
              role="option"
              aria-selected={index === selectedIndex}
              tabIndex={-1}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => selectOptionAndCleanUp(menuOption)}
              onMouseEnter={() => setHighlightedIndex(index)}
              className="flex cursor-pointer flex-col rounded-sm px-2 py-1.5 text-sm aria-selected:bg-inset"
            >
              <span>
                {menuOption.option.label} <span className="text-xs text-muted-foreground">{menuOption.option.description}</span>
              </span>
              {exampleOf(menuOption.option.value) ? (
                <span className="truncate font-mono text-xs text-muted-foreground" title={exampleOf(menuOption.option.value)}>
                  e.g. {exampleOf(menuOption.option.value)}
                </span>
              ) : null}
            </div>
          ))}
        </div>,
        anchorRef.current,
      )
    : null;

/** `@` opens the placeholder menu; Enter or Tab inserts the highlighted one, before any other Enter handler */
export function PlaceholderMenuPlugin() {
  const [editor] = useLexicalComposerContext();
  const [query, setQuery] = useState<string | null>(null);
  const triggerFn = useBasicTypeaheadTriggerMatch('@', { minLength: 0 });
  const exampleOf = usePlaceholderExample();
  const options = useMemo(
    () => ISSUE_TEMPLATE_PLACEHOLDER_OPTIONS.filter((option) => matches(option, query ?? '')).map((option) => new PlaceholderMenuOption(option)),
    [query],
  );

  const select = useCallback(
    (menuOption: PlaceholderMenuOption, textNode: TextNode | null, closeMenu: () => void) => {
      editor.update(() => {
        const node = $createTemplatePlaceholderNode(menuOption.option.value);
        if (textNode) textNode.replace(node);
        else $insertNodes([node]);
        node.selectNext();
        closeMenu();
      });
    },
    [editor],
  );

  return (
    <LexicalTypeaheadMenuPlugin<PlaceholderMenuOption>
      options={options}
      onQueryChange={setQuery}
      onSelectOption={select}
      triggerFn={triggerFn}
      menuRenderFn={menuRenderer(exampleOf)}
      anchorClassName="z-50"
      commandPriority={COMMAND_PRIORITY_CRITICAL}
      preselectFirstItem
    />
  );
}

/** Typed or pasted `{{placeholder}}` become blocks; a single line field drops line breaks */
export function PlaceholderTransformPlugin({ isMultiline }: { isMultiline: boolean }) {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    const unregisterToken = editor.registerNodeTransform(TextNode, (node) => {
      if (node.isSimpleText()) $replacePlaceholderToken(node);
    });
    if (isMultiline) return unregisterToken;
    return mergeRegister(
      unregisterToken,
      editor.registerNodeTransform(LineBreakNode, (node) => void node.replace($createTextNode(' '))),
      editor.registerCommand(
        KEY_ENTER_COMMAND,
        (event) => {
          event?.preventDefault();
          return true;
        },
        COMMAND_PRIORITY_LOW,
      ),
    );
  }, [editor, isMultiline]);

  return null;
}
