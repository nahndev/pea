import { ErrorCode } from '@tomato/constants';
import type { CurrentUser } from '@tomato/types';
import type { Todo } from '../../generated/client';
import { TodosRepository } from './todos.repository';
import { TodosService } from './todos.service';

describe('TodosService', () => {
  const at = new Date('2026-12-08T09:30:00.000Z');
  const user = { id: 'u-1', name: 'Ann', username: 'ann', group: { id: 'g-1', name: 'Team' }, permissions: [] } as CurrentUser;
  const todo = (overrides: Partial<Todo> = {}): Todo => ({
    id: 't-1',
    ownerId: 'u-1',
    raw: 'Send report 9:30',
    title: 'Send report',
    startAt: at,
    completedAt: null,
    createdAt: at,
    updatedAt: at,
    ...overrides,
  });
  const codeOf = async (promise: Promise<unknown>) =>
    ((await promise.catch((e: Error) => e)) as { getResponse: () => { code: string } }).getResponse().code;

  let todosRepository: jest.Mocked<Pick<TodosRepository, 'findMany' | 'findCompletedBefore' | 'findById' | 'create' | 'update' | 'delete'>>;
  let todosService: TodosService;

  beforeEach(() => {
    todosRepository = {
      findMany: jest.fn().mockResolvedValue([todo()]),
      findCompletedBefore: jest.fn().mockResolvedValue({ items: [], total: 0 }),
      findById: jest.fn().mockResolvedValue(todo()),
      create: jest.fn().mockImplementation(async (data: Partial<Todo>) => todo(data)),
      update: jest.fn().mockImplementation(async (id: string, data: Partial<Todo>) => todo({ id, ...data })),
      delete: jest.fn(),
    };
    todosService = new TodosService(todosRepository as unknown as TodosRepository);
  });

  it('lists the own todos of the range', async () => {
    const todos = await todosService.list(user, { from: '2026-12-08T00:00:00.000Z', to: '2026-12-09T00:00:00.000Z' });

    expect(todosRepository.findMany).toHaveBeenCalledWith('u-1', { from: new Date('2026-12-08T00:00:00.000Z'), to: new Date('2026-12-09T00:00:00.000Z') });
    expect(todos).toEqual([expect.objectContaining({ id: 't-1', startAt: at.toISOString(), completedAt: null })]);
  });

  it('rejects a range whose end is not after its start', async () => {
    expect(await codeOf(todosService.list(user, { from: '2026-12-09T00:00:00.000Z', to: '2026-12-08T00:00:00.000Z' }))).toBe(ErrorCode.BAD_REQUEST);
  });

  it('pages the own history', async () => {
    await todosService.history(user, { before: '2026-12-08T00:00:00.000Z', limit: 20, offset: 40 });

    expect(todosRepository.findCompletedBefore).toHaveBeenCalledWith('u-1', new Date('2026-12-08T00:00:00.000Z'), 20, 40);
  });

  it('gives a new todo to the current user', async () => {
    await todosService.create(user, { raw: 'Write notes', title: 'Write notes' });

    expect(todosRepository.create).toHaveBeenCalledWith({ ownerId: 'u-1', raw: 'Write notes', title: 'Write notes', startAt: null });
  });

  it('completes, reopens and clears the start time', async () => {
    await todosService.update(user, 't-1', { isCompleted: true });
    expect(todosRepository.update).toHaveBeenLastCalledWith('t-1', expect.objectContaining({ completedAt: expect.any(Date) }));

    await todosService.update(user, 't-1', { isCompleted: false, startAt: null });
    expect(todosRepository.update).toHaveBeenLastCalledWith('t-1', expect.objectContaining({ completedAt: null, startAt: null }));
  });

  it('rejects editing a completed todo unless it is reopened', async () => {
    todosRepository.findById.mockResolvedValue(todo({ completedAt: at }));

    expect(await codeOf(todosService.update(user, 't-1', { title: 'Send it' }))).toBe(ErrorCode.TODO_COMPLETED);
    await expect(todosService.update(user, 't-1', { title: 'Send it', isCompleted: false })).resolves.toMatchObject({ title: 'Send it', completedAt: null });
  });

  it('does not find the todo of another user', async () => {
    todosRepository.findById.mockResolvedValue(null);

    expect(await codeOf(todosService.update(user, 't-1', { isCompleted: true }))).toBe(ErrorCode.TODO_NOT_FOUND);
    expect(await codeOf(todosService.remove(user, 't-1'))).toBe(ErrorCode.TODO_NOT_FOUND);
    expect(todosRepository.delete).not.toHaveBeenCalled();
  });
});
