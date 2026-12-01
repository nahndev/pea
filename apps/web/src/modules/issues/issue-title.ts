import type { SubjectView } from '@tomato/types';

/** `[<rule>] <name> - <context>`, without the dash when there is no context */
export const issueTitle = (ruleLabel: string, { name, context }: Pick<SubjectView, 'name' | 'context'>): string =>
  `[${ruleLabel}] ${name}${context ? ` - ${context}` : ''}`;
