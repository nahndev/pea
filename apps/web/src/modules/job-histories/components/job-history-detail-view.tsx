'use client';

import type { JobHistoryView } from '@tomato/types';
import { Skeleton, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@tomato/ui';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Breadcrumbs } from '@/shared/components/breadcrumbs';
import { ErrorState } from '@/shared/components/error-state';
import { LinkTableRow } from '@/shared/components/link-table-row';
import { PageHeader } from '@/shared/components/page-header';
import { StatusBadge } from '@/shared/components/status-badge';
import { getErrorMessage } from '@/shared/lib/error-messages';
import { formatDateTime } from '@/shared/lib/format';
import { useJobHistory } from '../hooks/use-job-histories';
import { JOB_HISTORY_STATUS_STYLE, JOB_LOG_LEVEL_CLASS, JOB_TASK_STATUS_STYLE, JOB_TRIGGER_LABEL } from '../job-histories.constants';
import { formatRunDuration } from '../job-histories.format';

interface JobHistoryDetailViewProps {
  jobHistoryId: string;
}

const LOG_TIME = new Intl.DateTimeFormat('en-GB', { timeStyle: 'medium' });

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-medium">{title}</h2>
      {children}
    </section>
  );
}

/** ` (-1 day, -2 hours)`, empty without offset */
const formatOffset = ({ offsetDay = 0, offsetTime = 0 }: JobHistoryView['params']) => {
  const parts = [
    offsetDay ? `${offsetDay > 0 ? '+' : ''}${offsetDay} day${Math.abs(offsetDay) === 1 ? '' : 's'}` : null,
    offsetTime ? `${offsetTime > 0 ? '+' : ''}${offsetTime} hour${Math.abs(offsetTime) === 1 ? '' : 's'}` : null,
  ].filter(Boolean);
  return parts.length ? ` (${parts.join(', ')})` : '';
};

function Params({ history }: { history: JobHistoryView }) {
  const { params, trigger, startedAt, finishedAt } = history;
  const entries: [string, ReactNode][] = [
    ['Trigger', params.triggeredBy ? `${JOB_TRIGGER_LABEL[trigger]} by ${params.triggeredBy.name}` : JOB_TRIGGER_LABEL[trigger]],
    ['Schedule', params.cronExpression ? <span key="cron" className="font-mono">{params.cronExpression}</span> : '—'],
    ['Run date', formatDateTime(params.runAt)],
    ['Log date', `${formatDateTime(params.logAt ?? params.runAt)}${formatOffset(params)}`],
    ['Started', formatDateTime(startedAt)],
    ['Finished', finishedAt ? formatDateTime(finishedAt) : '—'],
    ['Duration', formatRunDuration(startedAt, finishedAt) ?? '—'],
  ];
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 rounded-lg border bg-card p-5 text-sm shadow-card sm:grid-cols-3">
      {entries.map(([label, value]) => (
        <div key={label} className="flex flex-col gap-0.5">
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Tasks({ history }: { history: JobHistoryView }) {
  if (!history.details.length) return <p className="text-sm text-muted-foreground">No task finished yet.</p>;
  return (
    <div className="rounded-lg border bg-card shadow-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Task</TableHead>
            <TableHead>Log file</TableHead>
            <TableHead>Analysis</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Issues</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {history.details.map(({ taskId, name, schema, repo, resource, file, title, status, analysisId, issueCount }) => (
            <LinkTableRow key={taskId} href={analysisId ? `/analyses/${analysisId}` : undefined}>
              <TableCell>
                <div className="font-medium">{name}</div>
                <div className="text-xs text-muted-foreground">
                  {schema} · {repo.name}
                </div>
              </TableCell>
              <TableCell>
                <div className="font-mono text-xs break-all">{file ?? '—'}</div>
                <div className="text-xs text-muted-foreground">{resource.name}</div>
              </TableCell>
              <TableCell>
                {analysisId ? (
                  <Link href={`/analyses/${analysisId}`} className="hover:underline focus-ring rounded-sm">
                    {title}
                  </Link>
                ) : (
                  <span className="text-muted-foreground">{title}</span>
                )}
              </TableCell>
              <TableCell>
                <StatusBadge style={JOB_TASK_STATUS_STYLE[status]} />
              </TableCell>
              <TableCell className="text-right tabular-nums">{issueCount ?? '—'}</TableCell>
            </LinkTableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function Errors({ history }: { history: JobHistoryView }) {
  const taskNames = new Map(history.details.map(({ taskId, name }) => [taskId, name]));
  return (
    <ul className="flex flex-col gap-2 rounded-lg border border-danger-border bg-card p-5 text-sm shadow-card">
      {history.errors.map(({ taskId, code, detail }, index) => (
        <li key={index} className="flex flex-col gap-0.5">
          <span>
            {taskId ? <span className="font-medium">{taskNames.get(taskId) ?? taskId}: </span> : null}
            {getErrorMessage(code)}
          </span>
          <span className="font-mono text-xs text-muted-foreground break-all">
            {code}
            {detail ? ` · ${detail}` : null}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Logs({ history }: { history: JobHistoryView }) {
  if (!history.logs.length) return <p className="text-sm text-muted-foreground">No log yet.</p>;
  return (
    <ol className="flex flex-col gap-1 overflow-x-auto rounded-lg border bg-card p-4 font-mono text-xs shadow-card">
      {history.logs.map(({ at, level, message }, index) => (
        <li key={index} className="flex gap-3 whitespace-pre-wrap break-all">
          <time dateTime={at} className="shrink-0 text-muted-foreground">
            {LOG_TIME.format(new Date(at))}
          </time>
          <span className={`w-12 shrink-0 ${JOB_LOG_LEVEL_CLASS[level]}`}>{level}</span>
          <span>{message}</span>
        </li>
      ))}
    </ol>
  );
}

export function JobHistoryDetailView({ jobHistoryId }: JobHistoryDetailViewProps) {
  const { data, error } = useJobHistory(jobHistoryId);

  if (error) return <ErrorState error={error} />;
  if (!data) return <Skeleton className="h-40 w-full max-w-5xl" />;

  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader title={data.job.name} description={`Run of ${formatDateTime(data.startedAt)}`}>
          <Breadcrumbs
            entries={[
              { label: 'Jobs', href: '/jobs' },
              { label: data.job.name, href: `/jobs/${data.job.id}` },
              { label: formatDateTime(data.startedAt) },
            ]}
          />
        </PageHeader>
        <StatusBadge style={JOB_HISTORY_STATUS_STYLE[data.status]} hasDot />
      </div>
      <Params history={data} />
      <Section title={`Tasks (${data.details.length}/${data.taskCount})`}>
        <Tasks history={data} />
      </Section>
      {data.errors.length ? (
        <Section title="Errors">
          <Errors history={data} />
        </Section>
      ) : null}
      <Section title="Logs">
        <Logs history={data} />
      </Section>
    </div>
  );
}
