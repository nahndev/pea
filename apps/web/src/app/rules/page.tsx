import { buttonVariants } from '@tomato/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PlusIcon } from 'lucide-react';
import { RuleListView, ruleListParamsSchema } from '@/modules/rules';
import { PageHeader } from '@/shared/components/page-header';
import { navSectionOf } from '@/shared/lib/navigation';
import { SchemaTabs } from '@/shared/components/schema-tabs';
import { buildHref } from '@/shared/lib/pagination';
import { withCachedOrdering } from '@/shared/lib/sort-cache';
import { SortTable } from '@/shared/lib/sort.constants';

export const metadata: Metadata = { title: 'Rules' };

interface RulesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function RulesPage({ searchParams }: RulesPageProps) {
  const params = ruleListParamsSchema.parse(await withCachedOrdering(SortTable.RULES, await searchParams));
  const { schema } = params;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader eyebrow={navSectionOf('/rules')} title="Rules" description="Rules used to create issues. Open a rule to configure it." />
        <Link href={buildHref('/rules/new', { schema })} className={buttonVariants()}>
          <PlusIcon aria-hidden />
          Create rule
        </Link>
      </div>
      <SchemaTabs schema={schema} href={(value) => buildHref('/rules', { schema: value })} />
      <RuleListView params={params} />
    </>
  );
}
