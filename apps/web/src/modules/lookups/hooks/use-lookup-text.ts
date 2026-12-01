import { useQuery } from '@tanstack/react-query';
import { useCallback } from 'react';
import { resolveLookupText, toLookupDisplays } from '../lookup-text';
import { lookupsService } from '../services/lookups.service';

const NO_DISPLAYS: ReadonlyMap<string, string> = new Map();

/** Resolves dimension tokens with Lookup data; texts stay raw while loading or without access */
export const useLookupText = () => {
  const { data = NO_DISPLAYS } = useQuery({
    queryKey: ['lookups', 'list', {}],
    queryFn: () => lookupsService.list({}),
    select: toLookupDisplays,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
  return useCallback((text: string) => resolveLookupText(text, data), [data]);
};
