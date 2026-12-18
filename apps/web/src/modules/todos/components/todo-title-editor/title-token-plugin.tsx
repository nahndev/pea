'use client';

import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $getRoot, BLUR_COMMAND, COMMAND_PRIORITY_HIGH, KEY_ENTER_COMMAND, KEY_ESCAPE_COMMAND, mergeRegister } from 'lexical';
import { useEffect } from 'react';
import { $syncTitleTokens, SYNC_TAG } from './title-token-sync';

interface TitleTokenPluginProps {
  onChange: (text: string) => void;
  onSubmit: () => void;
  onCancel?: () => void;
  onBlur?: () => void;
}

export function TitleTokenPlugin({ onChange, onSubmit, onCancel, onBlur }: TitleTokenPluginProps) {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    const unregister = editor.registerUpdateListener(({ editorState, tags }) => {
      if (!tags.has(SYNC_TAG) && !editor.isComposing()) editor.update($syncTitleTokens, { tag: SYNC_TAG });
      onChange(editorState.read(() => $getRoot().getTextContent().replace(/\n/g, ' ')));
    });
    editor.update($syncTitleTokens, { tag: SYNC_TAG });
    return unregister;
  }, [editor, onChange]);

  useEffect(
    () =>
      mergeRegister(
        editor.registerCommand(
          KEY_ENTER_COMMAND,
          (event) => {
            event?.preventDefault();
            onSubmit();
            return true;
          },
          COMMAND_PRIORITY_HIGH,
        ),
        editor.registerCommand(
          KEY_ESCAPE_COMMAND,
          () => {
            if (!onCancel) return false;
            onCancel();
            return true;
          },
          COMMAND_PRIORITY_HIGH,
        ),
        editor.registerCommand(
          BLUR_COMMAND,
          () => {
            onBlur?.();
            return false;
          },
          COMMAND_PRIORITY_HIGH,
        ),
      ),
    [editor, onSubmit, onCancel, onBlur],
  );

  return null;
}
