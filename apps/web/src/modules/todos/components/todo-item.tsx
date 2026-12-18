'use client';

import type { TodoView } from '@tomato/types';
import { Button, Checkbox, cn, Spinner } from '@tomato/ui';
import { Trash2Icon } from 'lucide-react';
import { useState } from 'react';
import { useRelativeDayTime, useTimeAgo } from '../hooks/use-relative-time';
import { formatTime } from '../todo-dates';
import { isStarted } from '../todo-groups';
import type { TodoHandlers } from '../todos.types';
import { DeleteTodoDialog } from './delete-todo-dialog';
import { TodoItemEditor } from './todo-item-editor';
import { TodoTitleText } from './todo-title-text';

interface TodoItemProps extends TodoHandlers {
  todo: TodoView;
  now: Date;
  /** Started before another started todo */
  isStale?: boolean;
}

/** Double click an open todo to edit it */
export function TodoItem({ todo, now, isStale = false, onToggle, onDelete, onEdit }: TodoItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const isCompleted = Boolean(todo.completedAt);
  const isInProgress = isStarted(todo, now);
  const startedAgo = useTimeAgo(isInProgress ? todo.startAt : null);
  const startAt = useRelativeDayTime(todo.startAt);

  return (
    <li className="group flex items-center gap-3 rounded-md px-4 py-2.5 motion-base hover:bg-muted">
      <Checkbox
        checked={isCompleted}
        onCheckedChange={(checked) => onToggle(todo.id, checked === true)}
        aria-label={`Complete ${todo.title}`}
        className="rounded-full"
      />
      {isEditing ? (
        <div className="flex min-w-0 flex-1">
          <TodoItemEditor todo={todo} onSave={(draft) => onEdit(todo.id, draft)} onClose={() => setIsEditing(false)} />
        </div>
      ) : (
        <div className="flex min-w-0 flex-1 flex-col gap-0.5" onDoubleClick={isCompleted ? undefined : () => setIsEditing(true)}>
          <p
            title={todo.title}
            className={cn('truncate text-sm', isCompleted && 'text-muted-foreground line-through', isStale ? 'font-medium text-danger' : isInProgress && 'font-medium text-accent')}
          >
            <TodoTitleText title={todo.title} />
          </p>
          <p
            className={cn(
              'flex items-center gap-1.5 text-xs tabular-nums',
              isStale ? 'text-danger' : isInProgress ? 'text-accent' : 'text-muted-foreground',
            )}
          >
            {isInProgress ? <Spinner aria-label="In progress" className="size-3" /> : null}
            {todo.completedAt ? `Done at ${formatTime(new Date(todo.completedAt))}` : startedAgo ? `Started ${startedAgo}` : (startAt ?? 'No start time')}
          </p>
        </div>
      )}
      {isEditing ? null : (
        <Button
          variant="ghost"
          intent="neutral"
          size="icon-xs"
          aria-label={`Delete ${todo.title}`}
          className="shrink-0 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
          onClick={() => setIsConfirmingDelete(true)}
        >
          <Trash2Icon />
        </Button>
      )}
      <DeleteTodoDialog title={todo.title} isOpen={isConfirmingDelete} onOpenChange={setIsConfirmingDelete} onDelete={() => onDelete(todo.id)} />
    </li>
  );
}
