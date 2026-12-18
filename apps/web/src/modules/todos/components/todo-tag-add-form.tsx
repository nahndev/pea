'use client';

import { Input } from '@tomato/ui';
import { type FormEvent, useState } from 'react';
import { normalizeHexColor, normalizeTodoTagName } from '../todo-title';
import type { TodoTagInput } from '../todos.types';
import { toastApiError } from '../with-error-toast';
import { TodoColorPicker } from './todo-color-picker';

interface TodoTagAddFormProps {
  defaultColor: string;
  onAdd: (input: TodoTagInput) => Promise<void>;
}

/** A color and a name; `Enter` creates the tag */
export function TodoTagAddForm({ defaultColor, onAdd }: TodoTagAddFormProps) {
  const [name, setName] = useState('');
  const [pickedColor, setPickedColor] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const color = pickedColor ?? defaultColor;
  const normalizedName = normalizeTodoTagName(name);
  const normalizedColor = normalizeHexColor(color);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!normalizedName || !normalizedColor || isSaving) return;
    setIsSaving(true);
    try {
      await onAdd({ name: normalizedName, color: normalizedColor });
      setName('');
      setPickedColor(null);
    } catch (error) {
      toastApiError(error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="flex h-9 items-center gap-3 px-2">
      <TodoColorPicker value={color} onChange={setPickedColor} isInvalid={normalizedColor === null} />
      <Input
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="Add tag"
        aria-label="Tag name"
        aria-invalid={name.trim() !== '' && normalizedName === null}
        disabled={isSaving}
        className="h-8"
      />
    </form>
  );
}
