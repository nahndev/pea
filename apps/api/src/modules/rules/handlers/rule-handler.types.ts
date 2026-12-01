import type { DimensionCount } from '../../dimensions/dimensions.types';
import type { Rule } from '../../../generated/client';
import type { AnalysisContext } from '../../analyses/analyses.types';
import type { SubjectSource } from '../../subjects/subject';

export interface RuleIssue {
  ruleId: string;
  description: string;
  subject?: SubjectSource;
  dimensions?: DimensionCount[];
}

export interface RuleHandler {
  handle(rule: Rule, context: AnalysisContext): Promise<RuleIssue[]>;
}
