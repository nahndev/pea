import { LOOKUP_KEY_PATTERN, LookupSortField, MAX_LOOKUP_DISPLAY_LENGTH, MAX_LOOKUP_KEY_LENGTH, MAX_LOOKUP_VALUE_LENGTH } from '@tomato/constants';
import { z } from 'zod';
import { orderingParam } from '@/shared/lib/sort';

const text = (max: number) => z.string('required').trim().min(1, { message: 'required', abort: true }).max(max, 'too_long');

export const lookupSchema = z.object({
  key: text(MAX_LOOKUP_KEY_LENGTH).regex(LOOKUP_KEY_PATTERN, 'invalid_key'),
  value: text(MAX_LOOKUP_VALUE_LENGTH),
  display: text(MAX_LOOKUP_DISPLAY_LENGTH),
});

export type LookupInput = z.infer<typeof lookupSchema>;

export const lookupListParamsSchema = z.object({ ordering: orderingParam(LookupSortField) });

export type LookupListParams = z.infer<typeof lookupListParamsSchema>;
