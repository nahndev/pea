import type { IssueView } from '@tomato/types';

export type IssueSelection = ReadonlyMap<string, IssueView>;

export const EMPTY_SELECTION: IssueSelection = new Map();

/** Saved value is the selected issues as a JSON array; anything else reads as empty */
export const parseIssueSelection = (raw: string | null): IssueSelection => {
  if (!raw) return EMPTY_SELECTION;
  try {
    const issues: unknown = JSON.parse(raw);
    if (!Array.isArray(issues)) return EMPTY_SELECTION;
    return new Map(issues.filter((issue): issue is IssueView => typeof issue?.id === 'string').map((issue) => [issue.id, issue]));
  } catch {
    return EMPTY_SELECTION;
  }
};

export const serializeIssueSelection = (selection: IssueSelection): string => JSON.stringify([...selection.values()]);

/** Replaces saved copies with the fresh ones from `issues`; the same selection when nothing changed */
export const refreshIssueSelection = (selection: IssueSelection, issues: IssueView[]): IssueSelection => {
  const stale = issues.filter((issue) => selection.has(issue.id) && JSON.stringify(selection.get(issue.id)) !== JSON.stringify(issue));
  if (stale.length === 0) return selection;
  const next = new Map(selection);
  for (const issue of stale) next.set(issue.id, issue);
  return next;
};
