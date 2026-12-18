'use client';

import type { TodoView as Todo } from '@tomato/types';
import { useState } from 'react';
import { PageHeader } from '@/shared/components/page-header';
import { useNewTodoShortcut } from '../hooks/use-new-todo-shortcut';
import { useNow } from '../hooks/use-now';
import { useTodoMutations, useTodos } from '../hooks/use-todos';
import { addDays, findNextTick, startOfDay, toRange } from '../todo-dates';
import { findDoneToday, summarizeTodos } from '../todo-groups';
import { withErrorToast } from '../with-error-toast';
import { TodoBoard } from './todo-board';
import { TodoHistory } from './todo-history';
import { TodoTagsPanel } from './todo-tags-panel';

/** Start times of the open todos: the sections change from them on */
const openStartTimes = (todos: Todo[]) => todos.filter((todo) => !todo.completedAt && todo.startAt).map((todo) => new Date(todo.startAt as string));

/** The current user's todos of today, refreshed when a start time comes and at midnight */
export function TodoView() {
  const [today, setToday] = useState(() => startOfDay(new Date()));
  const { data: todos = [], isLoading, error } = useTodos(toRange(today, addDays(today, 1)));
  const now = useNow((current) => findNextTick(openStartTimes(todos), current).getTime());
  const { add, edit, setCompleted, remove } = useTodoMutations();
  const [quickAddKey, setQuickAddKey] = useState(0);
  const handlers = { onToggle: withErrorToast(setCompleted), onDelete: withErrorToast(remove), onEdit: withErrorToast(edit) };
  const { doneCount, total } = summarizeTodos(todos, now);

  if (startOfDay(now).getTime() !== today.getTime()) setToday(startOfDay(now));
  useNewTodoShortcut(() => setQuickAddKey((key) => key + 1));

  const description = [now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }), `${doneCount} of ${total} done`, 'Press N to add a todo'].join(' · ');

  return (
    <>
      <PageHeader title="Today" description={description} />
      <div className="flex flex-col gap-8 md:flex-row">
        <TodoTagsPanel />
        <div className="flex min-w-0 flex-1 flex-col gap-8">
          <TodoBoard todos={todos} now={now} isLoading={isLoading} error={error} quickAddKey={quickAddKey} onAdd={add} {...handlers} />
          <TodoHistory doneToday={findDoneToday(todos, now)} now={now} {...handlers} />
        </div>
      </div>
    </>
  );
}
