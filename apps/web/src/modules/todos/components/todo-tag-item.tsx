'use client';

import type { TodoTagView } from '@tomato/types';
import { Input } from '@tomato/ui';
import { useEffect, useState } from 'react';
import { normalizeHexColor, normalizeTodoTagName } from '../todo-title';
import { TODO_TAG_AUTO_SAVE_DELAY_MS } from '../todos.constants';
import type { TodoTagInput } from '../todos.types';
import { toastApiError } from '../with-error-toast';
import { TodoColorPicker } from './todo-color-picker';

interface TodoTagItemProps {
  tag: TodoTagView;
  onUpdate: (input: Partial<TodoTagInput>) => Promise<void>;
}

/** The color is saved as it changes; double click the name to rename it */
export function TodoTagItem({ tag, onUpdate }: TodoTagItemProps) {
  const [color, setColor] = useState(tag.color);
  const [draftName, setDraftName] = useState<string | null>(null);
  const normalizedColor = normalizeHexColor(color);

  useEffect(() => {
    if (!normalizedColor || normalizedColor === tag.color) return;
    const timeout = setTimeout(() => onUpdate({ color: normalizedColor }).catch(toastApiError), TODO_TAG_AUTO_SAVE_DELAY_MS);
    return () => clearTimeout(timeout);
  }, [normalizedColor, tag.color, onUpdate]);

  const rename = async () => {
    const name = normalizeTodoTagName(draftName);
    setDraftName(null);
    if (!name || name === tag.name) return;
    await onUpdate({ name }).catch(toastApiError);
  };

  return (
    <div className="flex h-9 items-center gap-3 px-2">
      <TodoColorPicker value={color} onChange={setColor} isInvalid={normalizedColor === null} />
      {draftName === null ? (
        <span className="truncate text-sm" title="Double click to rename" onDoubleClick={() => setDraftName(tag.name)}>
          #{tag.name}
        </span>
      ) : (
        <Input
          autoFocus
          value={draftName}
          onChange={(event) => setDraftName(event.target.value)}
          onBlur={() => void rename()}
          onKeyDown={(event) => {
            if (event.key === 'Enter') void rename();
            if (event.key === 'Escape') setDraftName(null);
          }}
          aria-label={`Name of #${tag.name}`}
          aria-invalid={normalizeTodoTagName(draftName) === null}
          className="h-8"
        />
      )}
    </div>
  );
}
