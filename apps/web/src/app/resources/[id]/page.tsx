import type { Metadata } from 'next';
import { ResourceDetailView } from '@/modules/resources';

export const metadata: Metadata = { title: 'Resource' };

interface ResourcePageProps {
  params: Promise<{ id: string }>;
}

export default async function ResourcePage({ params }: ResourcePageProps) {
  const { id } = await params;

  return <ResourceDetailView resourceId={id} />;
}
