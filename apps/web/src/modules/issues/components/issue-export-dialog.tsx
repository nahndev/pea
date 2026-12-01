'use client';

import type { IssueView } from '@tomato/types';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Label,
  RadioGroup,
  RadioGroupItem,
} from '@tomato/ui';
import { CheckIcon, CopyIcon, DownloadIcon } from 'lucide-react';
import { useState } from 'react';
import { ErrorState } from '@/shared/components/error-state';
import { downloadFile } from '@/shared/lib/download';
import { useExportIssues } from '../hooks/use-issues';
import { IssueExportScope } from '../issues.constants';
import type { IssueListParams } from '../issues.schemas';
import { issuesToCsv, issuesToMarkdown, toIssueExportRow } from '../issue-export';

const ExportAction = { COPY: 'copy', CSV: 'csv' } as const;
type ExportAction = (typeof ExportAction)[keyof typeof ExportAction];

/** Makes Excel read the CSV as UTF-8 */
const UTF8_BOM = '\uFEFF';

/** `ClipboardItem` takes a promise, so the copy keeps the click's permission while the issues load */
const copyText = (text: Promise<string>) =>
  navigator.clipboard.write([new ClipboardItem({ 'text/plain': text.then((value) => new Blob([value], { type: 'text/plain' })) })]);

interface IssueExportDialogProps {
  analysisId: string;
  params: IssueListParams;
  selected: IssueView[];
  pageItems: IssueView[];
  total: number;
}

export function IssueExportDialog({ analysisId, params, selected, pageItems, total }: IssueExportDialogProps) {
  const { mutateAsync: fetchAll } = useExportIssues(analysisId);
  const [isOpen, setIsOpen] = useState(false);
  const [scope, setScope] = useState<IssueExportScope>(IssueExportScope.PAGE);
  const [pendingAction, setPendingAction] = useState<ExportAction | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const changeOpen = (isNextOpen: boolean) => {
    if (pendingAction) return;
    if (isNextOpen) {
      setScope(selected.length > 0 ? IssueExportScope.SELECTED : IssueExportScope.PAGE);
      setIsCopied(false);
      setError(null);
    }
    setIsOpen(isNextOpen);
  };

  const loadRows = async () => {
    const issues = scope === IssueExportScope.SELECTED ? selected : scope === IssueExportScope.PAGE ? pageItems : await fetchAll(params);
    return issues.map(toIssueExportRow);
  };

  const run = async (action: ExportAction, task: () => Promise<void>) => {
    setPendingAction(action);
    setIsCopied(false);
    setError(null);
    try {
      await task();
      if (action === ExportAction.COPY) setIsCopied(true);
      else setIsOpen(false);
    } catch (caught) {
      setError(caught);
    } finally {
      setPendingAction(null);
    }
  };

  const handleCopy = () =>
    run(ExportAction.COPY, async () => {
      const rows = loadRows();
      await Promise.all([rows, copyText(rows.then(issuesToMarkdown))]);
    });

  const handleDownload = () =>
    run(ExportAction.CSV, async () => {
      downloadFile(`issues-${analysisId}.csv`, `${UTF8_BOM}${issuesToCsv(await loadRows())}`, 'text/csv;charset=utf-8');
    });

  const options = [
    { value: IssueExportScope.SELECTED, label: 'Selected issues', count: selected.length },
    { value: IssueExportScope.PAGE, label: 'This page', count: pageItems.length },
    { value: IssueExportScope.ALL, label: 'All issues matching the filters', count: total },
  ];
  const count = options.find((option) => option.value === scope)?.count ?? 0;

  return (
    <Dialog open={isOpen} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <Button variant="outlined" intent="neutral" size="sm" disabled={total === 0 && selected.length === 0}>
          <DownloadIcon />
          Export
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Export issues</DialogTitle>
          <DialogDescription>Copy the issues as Markdown, or download them as a CSV file.</DialogDescription>
        </DialogHeader>
        <RadioGroup value={scope} onValueChange={(value) => setScope(value as IssueExportScope)} aria-label="Issues to export">
          {options.map((option) => (
            <div key={option.value} className="flex items-center gap-2">
              <RadioGroupItem id={`export-${option.value}`} value={option.value} disabled={option.count === 0 || Boolean(pendingAction)} />
              <Label htmlFor={`export-${option.value}`} className="font-normal">
                {option.label}
                <span className="tabular-nums text-muted-foreground">({option.count})</span>
              </Label>
            </div>
          ))}
        </RadioGroup>
        {error ? <ErrorState error={error} title="Unable to export issues" /> : null}
        <DialogFooter>
          <Button type="button" variant="outlined" intent="neutral" onClick={handleCopy} disabled={count === 0 || Boolean(pendingAction)}>
            {isCopied ? <CheckIcon /> : <CopyIcon />}
            {pendingAction === ExportAction.COPY ? 'Copying…' : isCopied ? 'Copied' : 'Export to clipboard'}
          </Button>
          <Button type="button" onClick={handleDownload} disabled={count === 0 || Boolean(pendingAction)}>
            <DownloadIcon />
            {pendingAction === ExportAction.CSV ? 'Exporting…' : 'Export to CSV'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
