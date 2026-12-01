import { IdentitySortField, IdentityType, MAX_IDENTITY_ALIAS_LENGTH } from '@tomato/constants';
import { z } from 'zod';
import { orderingParam } from '@/shared/lib/sort';

/** Empty clears the alias */
export const identityAliasSchema = z.object({
  alias: z
    .string('invalid')
    .trim()
    .max(MAX_IDENTITY_ALIAS_LENGTH, 'too_long')
    .transform((alias) => alias || null),
});

export type IdentityAliasInput = z.infer<typeof identityAliasSchema>;

export const identityListParamsSchema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  type: z.enum(Object.values(IdentityType)).optional().catch(undefined),
  ordering: orderingParam(IdentitySortField),
});

export type IdentityListParams = z.infer<typeof identityListParamsSchema>;
