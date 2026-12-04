'use client';

import type { SubjectView } from '@tomato/types';
import { Button } from '@tomato/ui';
import { WrapTextIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { expandSubject } from '@/shared/lib/subject';
import { detectSubjectFormat, formatSql, parseEndpoint } from '../issue-subject-format';
import { SubjectFormat } from '../issues.constants';
import { CodeTokens } from './code-tokens';
import { HttpEndpoint } from './http-endpoint';
import { IssueCopyButton } from './issue-copy-button';
import { IssueDescription } from './issue-description';

/** Subject of an issue, shown by its kind: highlighted SQL, a Postman-like endpoint, a highlighted log line or plain text */
export function IssueSubjectContent({ subject }: { subject: SubjectView }) {
  const text = expandSubject(subject);
  const subjectFormat = detectSubjectFormat(subject.type, text);
  const [isFormatted, setIsFormatted] = useState(false);
  const shownText = useMemo(() => (isFormatted ? formatSql(text) : text), [isFormatted, text]);

  return (
    <div className="flex items-start gap-3 rounded-md bg-inset py-1.5 pr-1.5 pl-3">
      <code className="min-w-0 flex-1 py-1 font-mono text-xs leading-5 break-all whitespace-pre-wrap">
        <SubjectBody text={shownText} subjectFormat={subjectFormat} />
      </code>
      <div className="flex shrink-0 items-center gap-1">
        {subjectFormat === SubjectFormat.SQL ? (
          <Button variant="outlined" intent="neutral" size="xs" aria-pressed={isFormatted} onClick={() => setIsFormatted((value) => !value)}>
            <WrapTextIcon />
            {isFormatted ? 'Inline' : 'Format'}
          </Button>
        ) : null}
        <IssueCopyButton label="Copy" text={shownText} size="xs" />
      </div>
    </div>
  );
}

function SubjectBody({ text, subjectFormat }: { text: string; subjectFormat: SubjectFormat }) {
  switch (subjectFormat) {
    case SubjectFormat.SQL:
      return <CodeTokens code={text} language="sql" />;
    case SubjectFormat.LOG:
      return <CodeTokens code={text} language="issue-log" />;
    case SubjectFormat.API: {
      const endpoint = parseEndpoint(text);
      return endpoint ? <HttpEndpoint {...endpoint} /> : text;
    }
    default:
      return <IssueDescription text={text} />;
  }
}
