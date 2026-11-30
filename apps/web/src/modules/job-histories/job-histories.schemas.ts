import { JobHistoryStatus } from '@tomato/constants';
import { z } from 'zod';

const dateParam = () =>
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .catch(undefined);

export const jobHistoryListParamsSchema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  jobId: z.uuid().optional().catch(undefined),
  status: z.enum(JobHistoryStatus).optional().catch(undefined),
  /** `YYYY-MM-DD`, local day, inclusive */
  from: dateParam(),
  /** `YYYY-MM-DD`, local day, inclusive */
  to: dateParam(),
});

export type JobHistoryListParams = z.infer<typeof jobHistoryListParamsSchema>;
