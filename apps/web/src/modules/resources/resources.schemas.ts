import {
  DEFAULT_LOG_DATE_FORMAT,
  DEFAULT_LOG_TIME_FORMAT,
  LOG_FILE_PATTERN,
  ResourceSortField,
  ResourceType,
  MAX_LOG_FILE_PATTERN_LENGTH,
  MAX_LOG_FORMAT_LENGTH,
  PHP_DATE_FORMAT_PATTERN,
} from '@tomato/constants';
import { z } from 'zod';
import { orderingParam } from '@/shared/lib/sort';

const dateFormat = (fallback: string) =>
  z
    .string('required')
    .trim()
    .max(MAX_LOG_FORMAT_LENGTH, 'too_long')
    .transform((value) => value || fallback)
    .pipe(z.string().regex(PHP_DATE_FORMAT_PATTERN, 'invalid_format'));

const MAX_NAME_LENGTH = 255;

const COPY_SUFFIX = ' (copy)';

export const resourceSchema = z.object({
  name: z.string('required').trim().min(1, 'required').max(MAX_NAME_LENGTH, 'too_long'),
  type: z.enum(Object.values(ResourceType), 'invalid'),
  filePattern: z
    .string('required')
    .trim()
    .min(1, 'required')
    .max(MAX_LOG_FILE_PATTERN_LENGTH, 'too_long_path')
    .regex(LOG_FILE_PATTERN, 'invalid_path'),
  dateFormat: dateFormat(DEFAULT_LOG_DATE_FORMAT),
  timeFormat: dateFormat(DEFAULT_LOG_TIME_FORMAT),
});

export type ResourceInput = z.infer<typeof resourceSchema>;

export const toResourceCopy = ({ name, type, filePattern, dateFormat, timeFormat }: ResourceInput): ResourceInput => ({
  name: `${name.slice(0, MAX_NAME_LENGTH - COPY_SUFFIX.length)}${COPY_SUFFIX}`,
  type,
  filePattern,
  dateFormat,
  timeFormat,
});

export const resourceCreateParamsSchema = z.object({ from: z.uuid().optional().catch(undefined) });

export const resourceListParamsSchema = z.object({ ordering: orderingParam(ResourceSortField) });

export type ResourceListParams = z.infer<typeof resourceListParamsSchema>;
