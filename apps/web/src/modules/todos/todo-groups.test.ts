import type { TodoView } from '@tomato/types';
import { describe, expect, it } from 'vitest';
import { findDoneToday, groupByCompletedDay, findStaleIds, groupBySection, isStarted, summarizeTodos } from './todo-groups';

const now = new Date(2026, 11, 3, 11, 40);
const at = (day: number, hours: number, minutes = 0) => new Date(2026, 11, day, hours, minutes);

const makeTodo = (id: string, startAt: Date | null, completedAt: Date | null = null): TodoView => {
  const createdAt = new Date(2026, 11, 1).toISOString();
  return { id, raw: id, title: id, startAt: startAt?.toISOString() ?? null, completedAt: completedAt?.toISOString() ?? null, createdAt, updatedAt: createdAt };
};

describe('isStarted', () => {
  it('is started once its start time has come and while open', () => {
    expect(isStarted(makeTodo('a', at(3, 11)), now)).toBe(true);
    expect(isStarted(makeTodo('a', at(3, 11), at(3, 11, 30)), now)).toBe(false);
    expect(isStarted(makeTodo('a', at(3, 23, 59)), now)).toBe(false);
  });
});

describe('findStaleIds', () => {
  it('marks started todos older than the latest started one', () => {
    const todos = [makeTodo('oldest', at(3, 9)), makeTodo('older', at(3, 10)), makeTodo('latest', at(3, 11)), makeTodo('later', at(3, 16)), makeTodo('done', at(2, 9), at(3, 10))];
    expect([...findStaleIds(todos, now)]).toEqual(['oldest', 'older']);
  });

  it('marks nothing when at most one todo started', () => {
    expect(findStaleIds([makeTodo('only', at(3, 9)), makeTodo('later', at(3, 16))], now).size).toBe(0);
    expect(findStaleIds([], now).size).toBe(0);
  });
});

describe('groupBySection', () => {
  it('splits open todos into in progress, today and upcoming', () => {
    const todos = [makeTodo('started', at(3, 11, 21)), makeTodo('later', at(3, 16, 30)), makeTodo('thursday', at(5, 9)), makeTodo('no-start', null), makeTodo('done', null, at(3, 10, 15))];

    expect(groupBySection(todos, now).map(({ section, todos: group }) => [section, group.map(({ id }) => id)])).toEqual([
      ['in-progress', ['started']],
      ['today', ['later', 'no-start']],
      ['upcoming', ['thursday']],
    ]);
  });
});

describe('groupByCompletedDay / findDoneToday', () => {
  it('groups consecutive todos completed on the same day', () => {
    const todos = [makeTodo('a', null, at(2, 18)), makeTodo('b', null, at(2, 9)), makeTodo('c', null, new Date(2026, 10, 28, 9))];

    expect(groupByCompletedDay(todos).map(({ day, todos: group }) => [day, group.map(({ id }) => id)])).toEqual([
      [new Date(2026, 11, 2), ['a', 'b']],
      [new Date(2026, 10, 28), ['c']],
    ]);
  });

  it('keeps todos completed today, latest first', () => {
    const todos = [makeTodo('early', null, at(3, 8)), makeTodo('open', null), makeTodo('yesterday', null, at(2, 18)), makeTodo('late', null, at(3, 10, 15))];

    expect(findDoneToday(todos, now).map(({ id }) => id)).toEqual(['late', 'early']);
  });
});

describe('summarizeTodos', () => {
  it("counts today's todos", () => {
    const todos = [makeTodo('started', at(3, 11, 21)), makeTodo('later', at(3, 16, 30)), makeTodo('thursday', at(5, 9)), makeTodo('no-start', null), makeTodo('done', null, at(3, 10, 15)), makeTodo('yesterday', null, at(2, 18))];

    expect(summarizeTodos(todos, now)).toEqual({ total: 4, doneCount: 1 });
  });
});
