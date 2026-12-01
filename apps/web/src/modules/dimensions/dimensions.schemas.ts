import { DimensionSortField, DimensionType, MAX_DIMENSION_ALIAS_LENGTH } from '@tomato/constants';
import { z } from 'zod';
import { orderingParam } from '@/shared/lib/sort';

/** Empty clears the alias */
export const dimensionAliasSchema = z.object({
  alias: z
    .string('invalid')
    .trim()
    .max(MAX_DIMENSION_ALIAS_LENGTH, 'too_long')
    .transform((alias) => alias || null),
});

export type DimensionAliasInput = z.infer<typeof dimensionAliasSchema>;

export const dimensionListParamsSchema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  type: z.enum(Object.values(DimensionType)).optional().catch(undefined),
  ordering: orderingParam(DimensionSortField),
});

export type DimensionListParams = z.infer<typeof dimensionListParamsSchema>;
