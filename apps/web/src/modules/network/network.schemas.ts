import { z } from 'zod';

export const networkParamsSchema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
});

export type NetworkParams = z.infer<typeof networkParamsSchema>;
