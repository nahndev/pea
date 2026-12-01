import type { Metadata } from 'next';
import { DimensionListView, dimensionListParamsSchema } from '@/modules/dimensions';
import { PageHeader } from '@/shared/components/page-header';
import { navSectionOf } from '@/shared/lib/navigation';
import { withCachedOrdering } from '@/shared/lib/sort-cache';
import { SortTable } from '@/shared/lib/sort.constants';

export const metadata: Metadata = { title: 'Dimensions' };

interface DimensionsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function DimensionsPage({ searchParams }: DimensionsPageProps) {
  const params = dimensionListParamsSchema.parse(await withCachedOrdering(SortTable.DIMENSIONS, await searchParams));

  return (
    <>
      <PageHeader eyebrow={navSectionOf('/dimensions')} title="Dimensions" description="Ids seen in the logs (tenants, accounts). An alias is shown instead of the id." />
      <DimensionListView params={params} />
    </>
  );
}
