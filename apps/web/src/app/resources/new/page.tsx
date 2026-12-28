import type { Metadata } from 'next';
import { ResourceCreateView, ResourceDuplicateView, resourceCreateParamsSchema } from '@/modules/resources';

export const metadata: Metadata = { title: 'Add resource' };

interface CreateResourcePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function CreateResourcePage({ searchParams }: CreateResourcePageProps) {
  const { from } = resourceCreateParamsSchema.parse(await searchParams);

  return from ? <ResourceDuplicateView resourceId={from} /> : <ResourceCreateView />;
}
