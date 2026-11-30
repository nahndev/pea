import { JobHistoryStatus } from '@tomato/constants';
import { z } from 'zod';

export const jobHistoryListParamsSchema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  status: z.enum(JobHistoryStatus).optional().catch(undefined),
});

export type JobHistoryListParams = z.infer<typeof jobHistoryListParamsSchema>;
