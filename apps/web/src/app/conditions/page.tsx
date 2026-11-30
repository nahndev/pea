import { buttonVariants } from '@tomato/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PlusIcon } from 'lucide-react';
import { ConditionListView, conditionListParamsSchema } from '@/modules/conditions';
import { PageHeader } from '@/shared/components/page-header';
import { navSectionOf } from '@/shared/lib/navigation';
import { SchemaTabs } from '@/shared/components/schema-tabs';
import { buildHref } from '@/shared/lib/pagination';
import { withCachedOrdering } from '@/shared/lib/sort-cache';
import { SortTable } from '@/shared/lib/sort.constants';

export const metadata: Metadata = { title: 'Conditions' };

interface ConditionsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function ConditionsPage({ searchParams }: ConditionsPageProps) {
  const params = conditionListParamsSchema.parse(await withCachedOrdering(SortTable.CONDITIONS, await searchParams));
  const { schema } = params;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader eyebrow={navSectionOf('/conditions')} title="Conditions" description="Limits checked on each metric of an analysis schema. Open a condition to edit it." />
        <Link href={buildHref('/conditions/new', { schema })} className={buttonVariants()}>
          <PlusIcon aria-hidden />
          Create condition
        </Link>
      </div>
      <SchemaTabs schema={schema} href={(value) => buildHref('/conditions', { schema: value })} />
      <ConditionListView params={params} />
    </>
  );
}
