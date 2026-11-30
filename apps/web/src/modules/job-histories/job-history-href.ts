import type { JobHistoryListParams } from './job-histories.schemas';

export const jobHistoryHref = (id: string) => `/jobs/histories/${id}`;

/** Search params of the run list, first page and empty filters left out */
export const jobHistorySearchParams = ({ page, jobId, status, from, to }: JobHistoryListParams) => ({
  page: page > 1 ? page : undefined,
  jobId,
  status,
  from,
  to,
});
