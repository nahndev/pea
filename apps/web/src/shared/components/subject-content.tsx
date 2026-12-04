'use client';

import type { SubjectView } from '@tomato/types';
import { Button } from '@tomato/ui';
import { WrapTextIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { expandSubject } from '../lib/subject';
import { detectSubjectFormat, formatSql, parseEndpoint } from '../lib/subject-format';
import { SubjectFormat } from '../lib/subject-format.constants';
import { CodeTokens } from './code-tokens';
import { HttpEndpoint } from './http-endpoint';
import { CopyButton } from './copy-button';
import { RichText } from './rich-text';

/** A subject shown by its kind: highlighted SQL, a Postman-like endpoint, a highlighted log line or plain text */
export function SubjectContent({ subject }: { subject: SubjectView }) {
  const text = expandSubject(subject);
  const subjectFormat = detectSubjectFormat(subject.type, text);
  const [isFormatted, setIsFormatted] = useState(false);
  const shownText = useMemo(() => (isFormatted ? formatSql(text) : text), [isFormatted, text]);

  return (
    <div className="group/subject relative rounded-md bg-inset px-3 py-1.5">
      <code className="block py-1 font-mono text-xs leading-5 break-all whitespace-pre-wrap">
        <SubjectBody text={shownText} subjectFormat={subjectFormat} />
      </code>
      <div className="absolute top-1.5 right-1.5 flex items-center gap-1 rounded-md bg-inset opacity-0 transition-opacity group-focus-within/subject:opacity-100 group-hover/subject:opacity-100 [@media(hover:none)]:opacity-100">
        {subjectFormat === SubjectFormat.SQL ? (
          <Button variant="outlined" intent="neutral" size="xs" aria-pressed={isFormatted} onClick={() => setIsFormatted((value) => !value)}>
            <WrapTextIcon />
            {isFormatted ? 'Inline' : 'Format'}
          </Button>
        ) : null}
        <CopyButton label="Copy" text={shownText} size="xs" />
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
      return <RichText text={text} />;
  }
}
