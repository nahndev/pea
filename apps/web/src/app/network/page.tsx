import type { Metadata } from 'next';
import { NetworkView, networkParamsSchema } from '@/modules/network';
import { PageHeader } from '@/shared/components/page-header';
import { navSectionOf } from '@/shared/lib/navigation';

export const metadata: Metadata = { title: 'Network' };

interface NetworkPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function NetworkPage({ searchParams }: NetworkPageProps) {
  const { page } = networkParamsSchema.parse(await searchParams);

  return (
    <>
      <PageHeader eyebrow={navSectionOf('/network')} title="Network" description="Download speed of the system to servers in other locations." />
      <NetworkView page={page} />
    </>
  );
}
