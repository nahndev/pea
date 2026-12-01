'use client';

import type { IssueView } from '@tomato/types';
import {
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Label,
} from '@tomato/ui';
import { CheckIcon, CopyIcon, DownloadIcon } from 'lucide-react';
import { useState } from 'react';
import { ErrorState } from '@/shared/components/error-state';
import { downloadFile } from '@/shared/lib/download';
import {
  DEFAULT_ISSUE_EXPORT_FIELDS,
  ISSUE_EXPORT_FIELD_LABEL,
  ISSUE_EXPORT_FIELDS,
  type IssueExportField,
} from '../issues.constants';
import { issuesToCsv, issuesToMarkdown, toIssueExportRow } from '../issue-export';

/** Makes Excel read the CSV as UTF-8 */
const UTF8_BOM = '﻿';

interface IssueExportDialogProps {
  analysisId: string;
  selected: IssueView[];
}

export function IssueExportDialog({ analysisId, selected }: IssueExportDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [fields, setFields] = useState<readonly IssueExportField[]>(DEFAULT_ISSUE_EXPORT_FIELDS);
  const [isCopying, setIsCopying] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const changeOpen = (isNextOpen: boolean) => {
    if (isNextOpen) {
      setIsCopied(false);
      setError(null);
    }
    setIsOpen(isNextOpen);
  };

  const toggleField = (field: IssueExportField, isChecked: boolean) => {
    setIsCopied(false);
    setFields((current) => (isChecked ? [...current, field] : current.filter((item) => item !== field)));
  };

  const toggleAll = (isChecked: boolean) => {
    setIsCopied(false);
    setFields(isChecked ? ISSUE_EXPORT_FIELDS : []);
  };

  const handleCopy = async () => {
    setIsCopying(true);
    setError(null);
    try {
      await navigator.clipboard.writeText(issuesToMarkdown(selected.map(toIssueExportRow), fields));
      setIsCopied(true);
    } catch (caught) {
      setError(caught);
    } finally {
      setIsCopying(false);
    }
  };

  const handleDownload = () => {
    downloadFile(`issues-${analysisId}.csv`, `${UTF8_BOM}${issuesToCsv(selected.map(toIssueExportRow), fields)}`, 'text/csv;charset=utf-8');
    setIsOpen(false);
  };

  const isAllChecked = fields.length === ISSUE_EXPORT_FIELDS.length;
  const canExport = selected.length > 0 && fields.length > 0 && !isCopying;

  return (
    <Dialog open={isOpen} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <Button variant="outlined" intent="neutral" size="sm" disabled={selected.length === 0} title={selected.length === 0 ? 'Select issues to export' : undefined}>
          <DownloadIcon />
          Export
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Export issues</DialogTitle>
          <DialogDescription>
            Export the <span className="tabular-nums">{selected.length}</span> selected issues with the fields below, as Markdown or as a CSV file.
          </DialogDescription>
        </DialogHeader>
        <fieldset className="flex flex-col gap-3">
          <legend className="sr-only">Fields to export</legend>
          <div className="flex items-center gap-2">
            <Checkbox
              id="export-field-all"
              checked={isAllChecked ? true : fields.length > 0 ? 'indeterminate' : false}
              onCheckedChange={(checked) => toggleAll(checked === true)}
            />
            <Label htmlFor="export-field-all">All fields</Label>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 border-t pt-3">
            {ISSUE_EXPORT_FIELDS.map((field) => (
              <div key={field} className="flex items-center gap-2">
                <Checkbox
                  id={`export-field-${field}`}
                  checked={fields.includes(field)}
                  onCheckedChange={(checked) => toggleField(field, checked === true)}
                />
                <Label htmlFor={`export-field-${field}`} className="font-normal">
                  {ISSUE_EXPORT_FIELD_LABEL[field]}
                </Label>
              </div>
            ))}
          </div>
        </fieldset>
        {error ? <ErrorState error={error} title="Unable to export issues" /> : null}
        <DialogFooter>
          <Button type="button" variant="outlined" intent="neutral" onClick={handleCopy} disabled={!canExport}>
            {isCopied ? <CheckIcon /> : <CopyIcon />}
            {isCopying ? 'Copying…' : isCopied ? 'Copied' : 'Export to clipboard'}
          </Button>
          <Button type="button" onClick={handleDownload} disabled={!canExport}>
            <DownloadIcon />
            Export to CSV
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
