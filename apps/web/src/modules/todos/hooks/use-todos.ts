import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { TodoTagView } from '@tomato/types';
import { useMemo } from 'react';
import { todosService } from '../services/todos.service';
import type { TodoDraft, TodoRange, TodoTagInput } from '../todos.types';

/** Todos of the range, plus every open todo */
export const useTodos = (range: TodoRange) =>
  useQuery({ queryKey: ['todos', 'list', range], queryFn: () => todosService.list(range), placeholderData: keepPreviousData });

/** Completed before `before`, latest first */
export const useTodoHistory = (before: string) =>
  useInfiniteQuery({
    queryKey: ['todos', 'history', before],
    queryFn: ({ pageParam }) => todosService.history(before, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) => {
      const loaded = pages.reduce((count, page) => count + page.items.length, 0);
      return loaded < lastPage.total ? loaded : undefined;
    },
  });

/** Every change refetches the boards and the history, so a reopened todo moves back */
export const useTodoMutations = () => {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['todos'] });

  const add = useMutation({
    mutationFn: ({ raw, title, startAt }: TodoDraft) => todosService.create({ raw, title, startAt: startAt?.toISOString() }),
    onSuccess: invalidate,
  });
  const edit = useMutation({
    mutationFn: ({ id, draft: { raw, title, startAt } }: { id: string; draft: TodoDraft }) => todosService.update(id, { raw, title, startAt: startAt?.toISOString() ?? null }),
    onSettled: invalidate,
  });
  const complete = useMutation({
    mutationFn: ({ id, isCompleted }: { id: string; isCompleted: boolean }) => todosService.update(id, { isCompleted }),
    onSettled: invalidate,
  });
  const remove = useMutation({ mutationFn: (id: string) => todosService.remove(id), onSuccess: invalidate });

  return {
    add: async (draft: TodoDraft) => void (await add.mutateAsync(draft)),
    edit: async (id: string, draft: TodoDraft) => void (await edit.mutateAsync({ id, draft })),
    setCompleted: async (id: string, isCompleted: boolean) => void (await complete.mutateAsync({ id, isCompleted })),
    remove: async (id: string) => void (await remove.mutateAsync(id)),
  };
};

/** Own tags and their colors by name */
export const useTodoTags = () => {
  const { data } = useQuery({ queryKey: ['todo-tags'], queryFn: todosService.listTags });
  const colors = useMemo(() => new Map((data ?? []).map((tag) => [tag.name, tag.color])), [data]);
  return { tags: data ?? [], colors };
};

export const useTodoTagMutations = () => {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['todo-tags'] });

  const add = useMutation({ mutationFn: (input: TodoTagInput) => todosService.createTag(input), onSuccess: invalidate });
  const update = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<TodoTagInput> }) => todosService.updateTag(id, input),
    onMutate: ({ id, input }) => queryClient.setQueryData<TodoTagView[]>(['todo-tags'], (tags) => tags?.map((tag) => (tag.id === id ? { ...tag, ...input } : tag))),
    onSettled: invalidate,
  });

  return {
    add: async (input: TodoTagInput) => void (await add.mutateAsync(input)),
    update: async (id: string, input: Partial<TodoTagInput>) => void (await update.mutateAsync({ id, input })),
  };
};
