import type { IssueView } from '@tomato/types';

export interface IssueGroup {
  subjectId: string;
  issues: IssueView[];
}

/** Groups consecutive issues of the same subject, keeping the list order */
export function groupIssuesBySubject(issues: IssueView[]): IssueGroup[] {
  const groups: IssueGroup[] = [];
  for (const issue of issues) {
    const last = groups.at(-1);
    if (last?.subjectId === issue.subject.uuid) last.issues.push(issue);
    else groups.push({ subjectId: issue.subject.uuid, issues: [issue] });
  }
  return groups;
}
