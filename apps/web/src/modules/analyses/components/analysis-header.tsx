'use client';

import { Permission } from '@tomato/constants';
import { Button, Skeleton, Tabs, TabsList, TabsTrigger } from '@tomato/ui';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { RequirePermission } from '@/modules/auth';
import { Breadcrumbs } from '@/shared/components/breadcrumbs';
import { ErrorState } from '@/shared/components/error-state';
import { PageHeader } from '@/shared/components/page-header';
import { formatDateTime } from '@/shared/lib/format';
import { useAnalysis, useAnalysisRunning, useRerunAnalysis } from '../hooks/use-analyses';
import { GateStatusBadge, ResultStatusBadge } from './analysis-status-badges';
import { DeleteAnalysisDialog } from './delete-analysis-dialog';

interface AnalysisHeaderProps {
  analysisId: string;
}

/** `segment` is the path after `/analyses/<id>`; empty for the overview */
const TABS = [
  { value: 'overview', segment: '', label: 'Overview' },
  { value: 'issues', segment: 'issues', label: 'Issues' },
  { value: 'metrics', segment: 'metrics', label: 'Metrics' },
] as const;

export function AnalysisHeader({ analysisId }: AnalysisHeaderProps) {
  const pathname = usePathname();
  const { data, error } = useAnalysis(analysisId);
  const isRunning = useAnalysisRunning(analysisId);
  const { mutate: rerun, isPending: isRerunning, error: rerunError } = useRerunAnalysis(analysisId);
  const activeTab = TABS.find(({ segment }) => pathname.split('/')[3] === (segment || undefined))?.value;

  if (error) return <ErrorState error={error} />;
  if (!data) return <Skeleton className="h-24 w-full max-w-md" />;

  const { repo, schema, title, latestResult, createdAt, file } = data;
  const repoHref = `/repos/${repo.slug}/${schema.toLowerCase()}`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader title={title} description={`Analysed on ${formatDateTime(createdAt)}`}>
          <Breadcrumbs
            entries={[
              { label: 'Repositories', href: '/repos' },
              { label: repo.name, href: repoHref },
              { label: title },
            ]}
          />
        </PageHeader>
        <div className="flex items-center gap-2">
          <RequirePermission permission={Permission.REPO_ANALYSIS}>
            <Button variant="outlined" size="sm" onClick={() => rerun()} disabled={isRerunning || isRunning}>
              {isRerunning || isRunning ? 'Analysing…' : 'Re-analyse'}
            </Button>
          </RequirePermission>
          <RequirePermission permission={Permission.REPO_DELETE}>
            <DeleteAnalysisDialog analysisId={analysisId} title={title} repoHref={repoHref} />
          </RequirePermission>
        </div>
      </div>
      {rerunError ? <ErrorState error={rerunError} title="Unable to re-analyse" /> : null}
      <dl className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <div className="flex items-center gap-2">
          <dt className="text-muted-foreground">Repository</dt>
          <dd className="break-all font-medium">{repo.name}</dd>
        </div>
        <div className="flex items-center gap-2">
          <dt className="text-muted-foreground">Result</dt>
          <dd>{latestResult ? <ResultStatusBadge status={latestResult.status} /> : 'Pending'}</dd>
          {isRunning ? <span role="status" className="text-xs text-muted-foreground">Processing…</span> : null}
        </div>
        <div className="flex items-center gap-2">
          <dt className="text-muted-foreground">Conditions</dt>
          <dd>
            <GateStatusBadge status={latestResult?.gateStatus ?? null} />
          </dd>
        </div>
        {file ? (
          <div className="flex items-center gap-2">
            <dt className="text-muted-foreground">File</dt>
            <dd className="break-all font-mono text-xs font-medium">{file}</dd>
          </div>
        ) : null}
      </dl>
      <Tabs value={activeTab}>
        <TabsList aria-label="Analysis sections">
          {TABS.map(({ value, segment, label }) => (
            <TabsTrigger key={value} value={value} asChild>
              <Link href={segment ? `/analyses/${analysisId}/${segment}` : `/analyses/${analysisId}`}>{label}</Link>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </div>
  );
}
