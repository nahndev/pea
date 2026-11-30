import type { Metadata } from 'next';
import { JobHistoryDetailView } from '@/modules/job-histories';

export const metadata: Metadata = { title: 'Job run' };

interface JobHistoryPageProps {
  params: Promise<{ id: string }>;
}

export default async function JobHistoryPage({ params }: JobHistoryPageProps) {
  const { id } = await params;

  return <JobHistoryDetailView jobHistoryId={id} />;
}
