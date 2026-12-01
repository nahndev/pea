export interface IssueDetailsFields {
  detail: string;
  rule: string;
  severity: string;
  status: string;
  count: number;
  raised: string;
  subject: string;
  /** Dimension values as tokens, empty when none */
  dimensions: string;
}

/** Markdown ticket body: detail, the card fields, then the subject as a code block */
export const issueDetails = ({ detail, rule, severity, status, count, raised, subject, dimensions }: IssueDetailsFields): string =>
  [
    detail,
    '',
    `- **Rule:** ${rule}`,
    `- **Severity:** ${severity}`,
    `- **Status:** ${status}`,
    `- **Count:** ${count}`,
    `- **Raised:** ${raised}`,
    ...(dimensions ? [`- **Dimensions:** ${dimensions}`] : []),
    '',
    '**Subject**',
    '',
    '```',
    subject,
    '```',
  ].join('\n');
