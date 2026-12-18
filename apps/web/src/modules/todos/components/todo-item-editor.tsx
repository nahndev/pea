'use client';

import type { TodoView } from '@tomato/types';
import { useCallback, useRef, useState } from 'react';
import { useTodoTags } from '../hooks/use-todos';
import { toTodoDraft } from '../todo-title';
import { todoTitleSchema } from '../todos.schemas';
import type { TodoDraft } from '../todos.types';
import { TodoTitleEditor } from './todo-title-editor/todo-title-editor';

interface TodoItemEditorProps {
  todo: TodoView;
  onSave: (draft: TodoDraft) => void;
  onClose: () => void;
}

/** `Enter` or blur saves, `Esc` cancels; an unchanged line is not sent */
export function TodoItemEditor({ todo, onSave, onClose }: TodoItemEditorProps) {
  const [value, setValue] = useState(todo.raw);
  const { colors } = useTodoTags();
  const isClosedRef = useRef(false);
  // `tomorrow` and `now` keep meaning what they meant when the todo was written
  const draft = toTodoDraft(value, new Date(todo.createdAt));
  const isValid = todoTitleSchema.safeParse(draft.title).success;

  const close = useCallback(() => {
    isClosedRef.current = true;
    onClose();
  }, [onClose]);

  const save = useCallback(() => {
    if (isClosedRef.current || !isValid) return;
    if (draft.raw !== todo.raw) onSave(draft);
    close();
  }, [isValid, draft, todo.raw, onSave, close]);

  return (
    <TodoTitleEditor
      placeholder="e.g. Send report tomorrow 9:30"
      initialValue={todo.raw}
      tagColors={colors}
      className="h-8 py-1.5"
      onChange={setValue}
      onSubmit={save}
      onCancel={close}
      onBlur={isValid ? save : close}
    />
  );
}
