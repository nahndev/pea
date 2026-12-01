import type { SubjectView } from '@tomato/types';

/** `[<rule>] <name> - <qualifier>`, without the dash when there is no qualifier */
export const issueTitle = (ruleLabel: string, { name, qualifier }: Pick<SubjectView, 'name' | 'qualifier'>): string =>
  `[${ruleLabel}] ${name}${qualifier ? ` - ${qualifier}` : ''}`;
