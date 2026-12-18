import type { Paginated, TodoTagView, TodoView } from '@tomato/types';
import { apiClient } from '@/shared/lib/api-client';
import { TODO_HISTORY_PAGE_SIZE } from '../todos.constants';
import type { TodoRange, TodoTagInput } from '../todos.types';

export const todosService = {
  async list(range: TodoRange) {
    const { data } = await apiClient.get<TodoView[]>('/todos', { params: range });
    return data;
  },

  async history(before: string, offset: number) {
    const { data } = await apiClient.get<Paginated<TodoView>>('/todos/history', { params: { before, offset, limit: TODO_HISTORY_PAGE_SIZE } });
    return data;
  },

  async create(input: { raw: string; title: string; startAt?: string }) {
    const { data } = await apiClient.post<TodoView>('/todos', input);
    return data;
  },

  async update(id: string, input: { raw?: string; title?: string; startAt?: string | null; isCompleted?: boolean }) {
    const { data } = await apiClient.patch<TodoView>(`/todos/${id}`, input);
    return data;
  },

  async remove(id: string) {
    await apiClient.delete(`/todos/${id}`);
  },

  async listTags() {
    const { data } = await apiClient.get<TodoTagView[]>('/todo-tags');
    return data;
  },

  async createTag(input: TodoTagInput) {
    const { data } = await apiClient.post<TodoTagView>('/todo-tags', input);
    return data;
  },

  async updateTag(id: string, input: Partial<TodoTagInput>) {
    const { data } = await apiClient.patch<TodoTagView>(`/todo-tags/${id}`, input);
    return data;
  },
};
