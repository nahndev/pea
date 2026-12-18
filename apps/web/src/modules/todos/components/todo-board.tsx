'use client';

import type { TodoView } from '@tomato/types';
import { Skeleton } from '@tomato/ui';
import { ErrorState } from '@/shared/components/error-state';
import { groupBySection } from '../todo-groups';
import { TODO_SECTION_TITLES } from '../todos.constants';
import type { TodoDraft, TodoHandlers } from '../todos.types';
import { TodoQuickAdd } from './todo-quick-add';
import { TodoSection } from './todo-section';

interface TodoBoardProps extends TodoHandlers {
  todos: TodoView[];
  now: Date;
  isLoading: boolean;
  error: unknown;
  /** Changing it focuses the quick add again */
  quickAddKey: number;
  onAdd: (draft: TodoDraft) => Promise<void>;
}

/** Open todos by section, then the quick add */
export function TodoBoard({ todos, now, isLoading, error, quickAddKey, onAdd, ...handlers }: TodoBoardProps) {
  if (error) return <ErrorState error={error} title="Unable to load todos" />;
  const groups = groupBySection(todos, now);

  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      {isLoading ? (
        <div className="flex flex-col gap-2 p-4">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-2/3" />
        </div>
      ) : (
        groups.map(({ section, todos: sectionTodos }) => <TodoSection key={section} title={TODO_SECTION_TITLES[section]} todos={sectionTodos} now={now} {...handlers} />)
      )}
      <div className={groups.length > 0 ? 'border-t' : undefined}>
        <TodoQuickAdd key={quickAddKey} onAdd={onAdd} />
      </div>
    </div>
  );
}
