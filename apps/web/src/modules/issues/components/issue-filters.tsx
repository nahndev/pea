import { IssueSubjectStatus, RuleType, Severity } from '@tomato/constants';
import { FilterOption, FilterSection, FilterSidebar } from '@/shared/components/filter-sidebar';
import { buildHref } from '@/shared/lib/pagination';
import { SEVERITY_STYLE } from '@/shared/lib/severity.constants';
import { ISSUE_SUBJECT_STATUS_STYLE, RULE_TYPE_LABEL } from '../issues.constants';
import type { IssueListParams } from '../issues.schemas';

type FilterKey = 'status' | 'severity' | 'ruleType';

interface IssueFiltersProps {
  pathname: string;
  params: IssueListParams;
}

export function IssueFilters({ pathname, params }: IssueFiltersProps) {
  const hasFilters = Boolean(params.status || params.severity || params.ruleType);
  const hrefWith = (key: FilterKey, value: string | undefined) =>
    buildHref(pathname, {
      status: params.status,
      severity: params.severity,
      ruleType: params.ruleType,
      ordering: params.ordering,
      [key]: params[key] === value ? undefined : value,
    });

  return (
    <FilterSidebar label="Issue filters" clearHref={hasFilters ? buildHref(pathname, { ordering: params.ordering }) : undefined}>
      <FilterSection title="Status" isDefaultOpen={Boolean(params.status)}>
        {Object.values(IssueSubjectStatus).map((status) => (
          <FilterOption key={status} href={hrefWith('status', status)} isActive={params.status === status} style={ISSUE_SUBJECT_STATUS_STYLE[status]} />
        ))}
      </FilterSection>
      <FilterSection title="Severity" isDefaultOpen>
        {Object.values(Severity).map((severity) => (
          <FilterOption key={severity} href={hrefWith('severity', severity)} isActive={params.severity === severity} style={SEVERITY_STYLE[severity]} />
        ))}
      </FilterSection>
      <FilterSection title="Rule" isDefaultOpen={Boolean(params.ruleType)} isScrollable>
        {Object.values(RuleType).map((ruleType) => (
          <FilterOption key={ruleType} href={hrefWith('ruleType', ruleType)} isActive={params.ruleType === ruleType}>
            {RULE_TYPE_LABEL[ruleType]}
          </FilterOption>
        ))}
      </FilterSection>
    </FilterSidebar>
  );
}
