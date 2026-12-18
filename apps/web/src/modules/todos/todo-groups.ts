import type { TodoView } from '@tomato/types';
import { addDays, startOfDay } from './todo-dates';
import { TodoSection } from './todos.constants';
import type { TodoSummary } from './todos.types';

export const isStarted = (todo: TodoView, now = new Date()) => !todo.completedAt && todo.startAt !== null && new Date(todo.startAt).getTime() <= now.getTime();

/** Started before the latest started one */
export const findStaleIds = (todos: TodoView[], now = new Date()) => {
  const started = todos.filter((todo) => isStarted(todo, now)).map((todo) => ({ id: todo.id, time: new Date(todo.startAt as string).getTime() }));
  const latest = Math.max(...started.map(({ time }) => time));
  return new Set(started.filter(({ time }) => time < latest).map(({ id }) => id));
};

const findSection = (todo: TodoView, now: Date): TodoSection | null => {
  if (todo.completedAt) return null;
  if (isStarted(todo, now)) return TodoSection.IN_PROGRESS;
  if (todo.startAt && new Date(todo.startAt) >= addDays(startOfDay(now), 1)) return TodoSection.UPCOMING;
  return TodoSection.TODAY;
};

/** Open todos only; keeps the input order and leaves out empty sections */
export const groupBySection = (todos: TodoView[], now = new Date()) =>
  Object.values(TodoSection)
    .map((section) => ({ section, todos: todos.filter((todo) => findSection(todo, now) === section) }))
    .filter((group) => group.todos.length > 0);

/** `todos` sorted by completion time; keeps their order */
export const groupByCompletedDay = (todos: TodoView[]) => {
  const groups: { day: Date; todos: TodoView[] }[] = [];
  for (const todo of todos) {
    const day = startOfDay(new Date(todo.completedAt ?? todo.createdAt));
    const last = groups.at(-1);
    if (last?.day.getTime() === day.getTime()) last.todos.push(todo);
    else groups.push({ day, todos: [todo] });
  }
  return groups;
};

/** Latest first: the history API only has those completed before today */
export const findDoneToday = (todos: TodoView[], now = new Date()) => {
  const today = startOfDay(now);
  return todos
    .filter((todo) => todo.completedAt && new Date(todo.completedAt) >= today)
    .sort((a, b) => (b.completedAt as string).localeCompare(a.completedAt as string));
};

/** Done today, out of those plus the open ones starting today or without start time */
export const summarizeTodos = (todos: TodoView[], now = new Date()): TodoSummary => {
  const today = startOfDay(now);
  const tomorrow = addDays(today, 1);
  const doneCount = todos.filter((todo) => todo.completedAt && new Date(todo.completedAt) >= today).length;
  const openCount = todos.filter((todo) => !todo.completedAt && (!todo.startAt || new Date(todo.startAt) < tomorrow)).length;
  return { total: doneCount + openCount, doneCount };
};
