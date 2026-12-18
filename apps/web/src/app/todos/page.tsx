import type { Metadata } from 'next';
import { TodoView } from '@/modules/todos';

export const metadata: Metadata = { title: 'Todos' };

export default function TodosPage() {
  return <TodoView />;
}
