'use client';

import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useEffect } from 'react';
import { getTagStyle, normalizeTodoTagName } from '../../todo-title';
import { TAG_TOKEN_ATTRIBUTE } from './tag-token-node';

/** Paints the tag nodes with the color of their tag */
export function TagColorPlugin({ colors }: { colors: ReadonlyMap<string, string> }) {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    const paint = () => {
      editor
        .getRootElement()
        ?.querySelectorAll<HTMLElement>(`[${TAG_TOKEN_ATTRIBUTE}]`)
        .forEach((element) => {
          const name = normalizeTodoTagName(element.textContent);
          const style = getTagStyle(name ? colors.get(name) : undefined);
          element.style.color = style?.color?.toString() ?? '';
          element.style.backgroundColor = style?.backgroundColor?.toString() ?? '';
        });
    };
    paint();
    return editor.registerUpdateListener(paint);
  }, [editor, colors]);

  return null;
}
