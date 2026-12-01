import { useQuery } from '@tanstack/react-query';
import { useCallback } from 'react';
import type { SubjectView } from '@tomato/types';
import { resolveLookupText, resolveSubjectText, toLookupDisplays } from '../lookup-text';
import { lookupsService } from '../services/lookups.service';

const NO_DISPLAYS: ReadonlyMap<string, string> = new Map();

/** Resolves context tokens with Lookup data; texts stay raw while loading or without access */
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

/** Text of a subject: its parts expanded, then context tokens resolved with Lookup data */
export const useSubjectText = () => {
  const displays = useLookupDisplays();
  return useCallback((subject: SubjectView) => resolveSubjectText(subject, displays), [displays]);
};
