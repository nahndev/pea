import type { Metadata } from 'next';
import { ResourceCreateView } from '@/modules/resources';

export const metadata: Metadata = { title: 'Add resource' };

export default function CreateResourcePage() {
  return <ResourceCreateView />;
}
