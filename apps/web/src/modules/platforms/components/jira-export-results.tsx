import type { JiraExportResult } from '@tomato/types';
import { ExternalLinkIcon } from 'lucide-react';

interface JiraExportResultsProps {
  results: JiraExportResult[];
}

export function JiraExportResults({ results }: JiraExportResultsProps) {
  const createdCount = results.filter(({ isCreated }) => isCreated).length;
  const keptCount = results.length - createdCount;

  return (
    <div role="status" className="flex flex-col gap-2 rounded-md border bg-muted/40 p-3 text-sm">
      <p>
        Created <span className="tabular-nums">{createdCount}</span> Jira issues
        {keptCount > 0 ? (
          <>
            ; <span className="tabular-nums">{keptCount}</span> already exported
          </>
        ) : null}
        .
      </p>
      <ul className="flex max-h-40 flex-wrap gap-x-3 gap-y-1 overflow-y-auto">
        {[...new Map(results.map((result) => [result.key, result])).values()].map(({ key, url, isCreated }) => (
          <li key={key}>
            <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-mono text-xs hover:underline focus-ring rounded-sm">
              {key}
              {isCreated ? null : <span className="font-sans text-muted-foreground">(existing)</span>}
              <ExternalLinkIcon aria-hidden className="size-3" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
