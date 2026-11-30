'use client';

import { JobHistoryStatus } from '@tomato/constants';
import { Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@tomato/ui';
import { useRouter } from 'next/navigation';
import { ALL_FILTER, JOB_HISTORY_STATUS_STYLE } from '../job-histories.constants';
import type { JobHistoryListParams } from '../job-histories.schemas';

interface JobHistoryFiltersProps {
  params: JobHistoryListParams;
  hrefOf: (params: JobHistoryListParams) => string;
  /** Options of the job filter; hidden when missing */
  jobs?: { id: string; name: string }[];
}

export function JobHistoryFilters({ params, hrefOf, jobs }: JobHistoryFiltersProps) {
  const router = useRouter();
  const update = (change: Partial<JobHistoryListParams>) => router.push(hrefOf({ ...params, ...change, page: 1 }), { scroll: false });
  const toFilter = (value: string) => (value === ALL_FILTER ? undefined : value);

  return (
    <div className="flex flex-wrap items-end gap-3">
      {jobs ? (
        <Select value={params.jobId ?? ALL_FILTER} onValueChange={(value) => update({ jobId: toFilter(value) })}>
          <SelectTrigger aria-label="Filter by job" className="w-52">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_FILTER}>All jobs</SelectItem>
            {jobs.map(({ id, name }) => (
              <SelectItem key={id} value={id}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}
      <Select value={params.status ?? ALL_FILTER} onValueChange={(value) => update({ status: toFilter(value) as JobHistoryStatus | undefined })}>
        <SelectTrigger aria-label="Filter by status" className="w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_FILTER}>All statuses</SelectItem>
          {Object.values(JobHistoryStatus).map((status) => (
            <SelectItem key={status} value={status}>
              {JOB_HISTORY_STATUS_STYLE[status].label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className="flex items-center gap-2">
        <Label htmlFor="job-history-from" className="text-muted-foreground">
          From
        </Label>
        <Input
          id="job-history-from"
          type="date"
          className="w-40"
          value={params.from ?? ''}
          max={params.to}
          onChange={(event) => update({ from: event.target.value || undefined })}
        />
        <Label htmlFor="job-history-to" className="text-muted-foreground">
          To
        </Label>
        <Input
          id="job-history-to"
          type="date"
          className="w-40"
          value={params.to ?? ''}
          min={params.from}
          onChange={(event) => update({ to: event.target.value || undefined })}
        />
      </div>
    </div>
  );
}
