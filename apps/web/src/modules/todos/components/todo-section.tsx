import type { TodoView } from '@tomato/types';
import { findStaleIds } from '../todo-groups';
import type { TodoHandlers } from '../todos.types';
import { TodoItem } from './todo-item';

interface TodoSectionProps extends TodoHandlers {
  title: string;
  todos: TodoView[];
  now: Date;
}

export function TodoSection({ title, todos, now, ...handlers }: TodoSectionProps) {
  const staleIds = findStaleIds(todos, now);

  return (
    <section aria-label={title} className="flex flex-col border-b border-border p-2 last:border-b-0">
      <h3 className="pt-3 pr-4 pb-1.5 pl-11 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
        {title} · {todos.length}
      </h3>
      <ul className="flex flex-col">
        {todos.map((todo) => (
          <TodoItem key={todo.id} todo={todo} now={now} isStale={staleIds.has(todo.id)} {...handlers} />
        ))}
      </ul>
    </section>
  );
}
