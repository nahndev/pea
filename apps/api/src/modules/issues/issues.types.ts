import type { DimensionValue, PlatformLinkView } from '@tomato/types';
import type { SubjectSource } from '../subjects/subject';

export interface NewIssue {
  ruleId: string;
  description?: string;
  severity: string;
  subject?: SubjectSource;
  dimensions?: DimensionValue[];
}

export interface IssueExportTarget {
  issueSubjectId: string;
  link: PlatformLinkView | null;
}
