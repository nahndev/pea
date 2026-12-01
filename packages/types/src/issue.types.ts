import type { IssueSubjectStatus, RuleType, Severity } from '@tomato/constants';
import type { DimensionValue } from './dimension.types';
import type { SubjectView } from './metric.types';
import type { PlatformLinkView } from './platform.types';

export interface IssueSubjectView {
  id: string;
  status: IssueSubjectStatus;
  links: PlatformLinkView[];
}

export interface IssueView {
  id: string;
  severity: Severity;
  description: string | null;
  subject: SubjectView;
  dimensions: DimensionValue[];
  issueSubject: IssueSubjectView;
  issueCount: number;
  createdAt: string;
  rule: { id: string; type: RuleType; description: string };
}
