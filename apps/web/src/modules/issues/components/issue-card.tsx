"use client";

import { PlatformLinks } from "@/modules/platforms";
import { RichText } from "@/shared/components/rich-text";
import { StatusBadge } from "@/shared/components/status-badge";
import { SubjectContent } from "@/shared/components/subject-content";
import {
  formatDateTime,
  formatNumber,
  formatRelativeTime,
} from "@/shared/lib/format";
import { SEVERITY_STYLE } from "@/shared/lib/severity.constants";
import type { IssueView } from "@tomato/types";
import { Checkbox } from "@tomato/ui";
import { LayersIcon } from "lucide-react";
import Link from "next/link";
import { RULE_TYPE_LABEL } from "../issues.constants";
import { IssueSubjectStatusSelect } from "./issue-subject-status-select";

interface IssueCardProps {
  issue: IssueView;
  href: string;
  isSelected: boolean;
  onSelect: (isSelected: boolean) => void;
}

export function IssueCard({
  issue,
  href,
  isSelected,
  onSelect,
}: IssueCardProps) {
  const ruleLabel = RULE_TYPE_LABEL[issue.rule.type];
  const details = issue.description ?? issue.rule.description;

  return (
    <article className="flex gap-3 rounded-lg border bg-card p-4 shadow-card transition-colors hover:border-primary/40">
      <Checkbox
        aria-label={`Select issue ${ruleLabel}`}
        checked={isSelected}
        onCheckedChange={(checked) => onSelect(checked === true)}
        className="mt-1"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="mb-1 flex items-start justify-between gap-3">
          <Link
            href={href}
            className="min-w-0 rounded-sm text-sm font-medium text-foreground focus-ring"
          >
            <RichText text={details} />
          </Link>
          <PlatformLinks
            links={issue.issueSubject.links}
            className="shrink-0 justify-end"
          />
        </div>
        <SubjectContent subject={issue.subject} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
          <IssueSubjectStatusSelect
            issueSubject={issue.issueSubject}
            size="sm"
            isBorderless
          />
          <StatusBadge style={SEVERITY_STYLE[issue.severity]} hasDot />
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <LayersIcon aria-hidden className="size-3.5" />
            {formatNumber(issue.issueCount)}{" "}
            {issue.issueCount === 1 ? "occurrence" : "occurrences"}
          </span>
          <time
            dateTime={issue.createdAt}
            title={formatDateTime(issue.createdAt)}
          >
            Last seen {formatRelativeTime(issue.createdAt)}
          </time>
        </div>
      </div>
    </article>
  );
}
