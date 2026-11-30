import type { Metadata } from 'next';
import { JobDetailView } from '@/modules/jobs';

export const metadata: Metadata = { title: 'Job' };

interface JobPageProps {
  params: Promise<{ id: string }>;
}

export default async function JobPage({ params }: JobPageProps) {
  const { id } = await params;

  return <JobDetailView jobId={id} />;
}
