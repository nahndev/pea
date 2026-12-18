'use client';

import { PlusIcon } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { useRelativeDayTime } from '../hooks/use-relative-time';
import { useTodoTags } from '../hooks/use-todos';
import { toTodoDraft } from '../todo-title';
import { todoTitleSchema } from '../todos.schemas';
import type { TodoDraft } from '../todos.types';
import { toastApiError } from '../with-error-toast';
import { TodoTitleEditor } from './todo-title-editor/todo-title-editor';

/** `Enter` adds the todo, with the start time read from the line */
export function TodoQuickAdd({ onAdd }: { onAdd: (draft: TodoDraft) => Promise<void> }) {
  const { colors } = useTodoTags();
  const [value, setValue] = useState('');
  const [editorKey, setEditorKey] = useState(0);
  const isSubmittingRef = useRef(false);
  const startAt = useRelativeDayTime(toTodoDraft(value).startAt);

  const submit = useCallback(async () => {
    const draft = toTodoDraft(value);
    if (!todoTitleSchema.safeParse(draft.title).success || isSubmittingRef.current) return;

    isSubmittingRef.current = true;
    try {
      await onAdd(draft);
      setValue('');
      setEditorKey((key) => key + 1);
    } catch (error) {
      toastApiError(error);
    } finally {
      isSubmittingRef.current = false;
    }
  }, [value, onAdd]);

  return (
    <div className="flex items-center gap-2 px-6 py-2">
      <PlusIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      <TodoTitleEditor
        key={editorKey}
        placeholder="Add a todo, e.g. Send report tomorrow 9:30"
        tagColors={colors}
        className="h-8 border-transparent px-1 py-1.5 focus-visible:ring-0"
        onChange={setValue}
        onSubmit={() => void submit()}
      />
      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{startAt ? `${startAt} · ` : null}Enter to save</span>
    </div>
  );
}
