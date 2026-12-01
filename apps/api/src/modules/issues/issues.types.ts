import type { PlatformLinkView } from '@tomato/types';
import type { DimensionCount } from '../dimensions/dimensions.types';
import type { SubjectSource } from '../subjects/subject';

export interface NewIssue {
  ruleId: string;
  description?: string;
  severity: string;
  subject?: SubjectSource;
  dimensions?: DimensionCount[];
}

export interface IssueExportTarget {
  issueSubjectId: string;
  link: PlatformLinkView | null;
}
