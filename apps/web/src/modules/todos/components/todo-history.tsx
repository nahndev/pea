'use client';

import type { TodoView } from '@tomato/types';
import { Spinner } from '@tomato/ui';
import { useEffect } from 'react';
import { ErrorState } from '@/shared/components/error-state';
import { useInView } from '../hooks/use-in-view';
import { useRelativeDay } from '../hooks/use-relative-time';
import { useTodoHistory } from '../hooks/use-todos';
import { startOfDay } from '../todo-dates';
import { groupByCompletedDay } from '../todo-groups';
import type { TodoHandlers } from '../todos.types';
import { TodoSection } from './todo-section';

function TodoHistoryDay({ day, ...props }: { day: Date; todos: TodoView[]; now: Date } & TodoHandlers) {
  return <TodoSection title={useRelativeDay(day) ?? ''} {...props} />;
}

interface TodoHistoryProps extends TodoHandlers {
  /** Completed today, latest first, shown before the older ones */
  doneToday: TodoView[];
  now: Date;
}

/** Completed todos by day, latest first; loads more at the end of the list */
export function TodoHistory({ doneToday, now, ...handlers }: TodoHistoryProps) {
  const { data, error, isLoading, hasNextPage, isFetchingNextPage, fetchNextPage } = useTodoHistory(startOfDay(now).toISOString());
  const { ref, isInView } = useInView<HTMLDivElement>();
  const older = data?.pages.flatMap((page) => page.items) ?? [];
  const total = (data?.pages[0]?.total ?? 0) + doneToday.length;

  useEffect(() => {
    if (isInView && hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [isInView, hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <section className="flex flex-col gap-3">
      <h2 className="px-1 text-sm font-medium">
        History <span className="font-normal text-muted-foreground">· {total}</span>
      </h2>
      {error ? <ErrorState error={error} title="Unable to load the history" /> : null}
      {!error && !isLoading && total === 0 ? <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">No completed todos yet.</p> : null}
      {total > 0 ? (
        <div className="overflow-hidden rounded-lg border bg-card">
          {groupByCompletedDay([...doneToday, ...older]).map(({ day, todos }) => (
            <TodoHistoryDay key={day.getTime()} day={day} todos={todos} now={now} {...handlers} />
          ))}
          <div ref={ref} className="flex min-h-px justify-center text-muted-foreground">
            {isFetchingNextPage ? <Spinner className="my-4" /> : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
