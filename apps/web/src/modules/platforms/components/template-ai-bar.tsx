'use client';

import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { Button, Input } from '@tomato/ui';
import { ArrowUpIcon, SparklesIcon, XIcon } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';

interface TemplateAiBarProps {
  onClose: () => void;
}

/** Replaces the toolbar while asking AI; the content is read only */
export function TemplateAiBar({ onClose }: TemplateAiBarProps) {
  const [editor] = useLexicalComposerContext();
  const [prompt, setPrompt] = useState('');

  useEffect(() => {
    editor.setEditable(false);
    return () => editor.setEditable(true);
  }, [editor]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
  };

  return (
    <div className="m-2 flex items-center gap-2">
      <div role="status" className="flex h-10 shrink-0 items-center gap-2 rounded-full bg-primary-soft px-4 text-sm">
        <span aria-hidden className="size-2 rounded-full bg-success" />
        Ready to help
      </div>
      <form onSubmit={submit} className="flex h-10 min-w-0 flex-1 items-center gap-1 rounded-full border border-primary pr-1 pl-3">
        <SparklesIcon aria-hidden className="size-4 shrink-0 text-primary" />
        <Input
          autoFocus
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Escape') return;
            event.stopPropagation();
            onClose();
          }}
          placeholder="Ask AI to edit this template"
          aria-label="Ask AI to edit this template"
          className="h-8 border-0 bg-transparent px-1 shadow-none [--c-focus:transparent]"
        />
        <Button type="submit" size="icon-sm" className="rounded-full" aria-label="Send" disabled={!prompt.trim()}>
          <ArrowUpIcon />
        </Button>
        <Button type="button" size="icon-sm" variant="ghost" intent="neutral" className="rounded-full" aria-label="Close AI" title="Close (Esc)" onClick={onClose}>
          <XIcon />
        </Button>
      </form>
    </div>
  );
}
