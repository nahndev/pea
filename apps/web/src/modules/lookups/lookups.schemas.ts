import { DIMENSION_VALUE_PATTERN, DimensionType, LookupSortField, MAX_LOOKUP_DISPLAY_LENGTH } from '@tomato/constants';
import { z } from 'zod';
import { orderingParam } from '@/shared/lib/sort';

export const lookupSchema = z.object({
  type: z.enum(Object.values(DimensionType), 'invalid'),
  value: z.string('required').trim().min(1, { message: 'required', abort: true }).regex(DIMENSION_VALUE_PATTERN, 'invalid_value'),
  display: z.string('required').trim().min(1, { message: 'required', abort: true }).max(MAX_LOOKUP_DISPLAY_LENGTH, 'too_long'),
});

export type LookupInput = z.infer<typeof lookupSchema>;

export const lookupListParamsSchema = z.object({ ordering: orderingParam(LookupSortField) });

export type LookupListParams = z.infer<typeof lookupListParamsSchema>;
