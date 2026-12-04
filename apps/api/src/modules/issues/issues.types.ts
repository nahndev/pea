import type { PlatformLinkView } from '@tomato/types';
import type { SubjectSource } from '../subjects/subject';

export interface NewIssue {
  ruleId: string;
  description?: string;
  severity: string;
  subject?: SubjectSource;
}

export interface IssueExportTarget {
  issueSubjectId: string;
  schema: string;
  link: PlatformLinkView | null;
}
