import type { Metadata } from 'next';
import { jobHistoryListParamsSchema } from '@/modules/job-histories';
import { JobDetailView } from '@/modules/jobs';

export const metadata: Metadata = { title: 'Job' };

interface JobPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function JobPage({ params, searchParams }: JobPageProps) {
  const { id } = await params;
  const historyParams = jobHistoryListParamsSchema.parse(await searchParams);

  return <JobDetailView jobId={id} historyParams={historyParams} />;
}
