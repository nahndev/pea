import { useQuery } from '@tanstack/react-query';
import { useCallback } from 'react';
import type { DimensionValue } from '@tomato/types';
import { lookupKey, resolveLookupText, toLookupDisplays } from '../lookup-text';
import { lookupsService } from '../services/lookups.service';

const NO_DISPLAYS: ReadonlyMap<string, string> = new Map();

/** Resolves dimension tokens with Lookup data; texts stay raw while loading or without access */
const useLookupDisplays = () => {
  const { data = NO_DISPLAYS } = useQuery({
    queryKey: ['lookups', 'list', {}],
    queryFn: () => lookupsService.list({}),
    select: toLookupDisplays,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
  return data;
};

export const useLookupText = () => {
  const displays = useLookupDisplays();
  return useCallback((text: string) => resolveLookupText(text, displays), [displays]);
};

/** Display of one dimension value, undefined without a lookup */
export const useLookupDisplay = () => {
  const displays = useLookupDisplays();
  return useCallback(({ type, value }: Pick<DimensionValue, 'type' | 'value'>) => displays.get(lookupKey(type, value)), [displays]);
};
