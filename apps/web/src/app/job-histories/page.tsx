import type { Metadata } from 'next';
import { JobHistories, jobHistoryListParamsSchema } from '@/modules/job-histories';
import { PageHeader } from '@/shared/components/page-header';
import { navSectionOf } from '@/shared/lib/navigation';

export const metadata: Metadata = { title: 'Job history' };

interface JobHistoriesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function JobHistoriesPage({ searchParams }: JobHistoriesPageProps) {
  const params = jobHistoryListParamsSchema.parse(await searchParams);

  return (
    <>
      <PageHeader eyebrow={navSectionOf('/job-histories')} title="Job history" description="Every run of the jobs, newest first." />
      <JobHistories params={params} pathname="/job-histories" />
    </>
  );
}
