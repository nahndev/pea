'use client';

import { Badge } from '@tomato/ui';
import { XIcon } from 'lucide-react';
import { useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { parseLabels } from '../platforms.schemas';

interface LabelsInputProps {
  id: string;
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  isInvalid?: boolean;
  describedBy?: string;
}

/** Labels as badges; Enter adds the typed one, Backspace on empty removes the last. Jira labels have no spaces, so none can be typed */
export function LabelsInput({ id, value, onChange, placeholder, isInvalid = false, describedBy }: LabelsInputProps) {
  const [draft, setDraft] = useState('');

  const add = (text: string) => {
    const labels = parseLabels(text).filter((label) => !value.includes(label));
    if (labels.length > 0) onChange([...value, ...labels]);
    setDraft('');
  };

  const keyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      add(draft);
    } else if (event.key === ' ') {
      event.preventDefault();
    } else if (event.key === 'Backspace' && draft === '' && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  };

  const paste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    add(draft + event.clipboardData.getData('text'));
  };

  return (
    <div
      aria-invalid={isInvalid}
      className="flex min-h-9 w-full flex-wrap items-center gap-1.5 rounded-md border border-input px-2 py-1.5 shadow-xs focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-(--c-focus) aria-invalid:border-danger"
    >
      {value.map((label) => (
        <Badge key={label} intent="neutral" className="gap-1 pr-1">
          {label}
          <button
            type="button"
            onClick={() => onChange(value.filter((item) => item !== label))}
            aria-label={`Remove label ${label}`}
            className="rounded-sm text-muted-foreground hover:text-foreground focus-ring"
          >
            <XIcon className="size-3" />
          </button>
        </Badge>
      ))}
      <input
        id={id}
        value={draft}
        onChange={(event) => setDraft(event.target.value.replace(/\s/g, ''))}
        onKeyDown={keyDown}
        onPaste={paste}
        onBlur={() => add(draft)}
        placeholder={value.length === 0 ? placeholder : undefined}
        aria-invalid={isInvalid}
        aria-describedby={describedBy}
        autoComplete="off"
        className="min-w-24 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground md:text-sm"
      />
    </div>
  );
}
