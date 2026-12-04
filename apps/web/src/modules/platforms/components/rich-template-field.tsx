'use client';

// @refresh reset

import { LexicalComposer, type InitialConfigType } from '@lexical/react/LexicalComposer';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary';
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin';
import { ListPlugin } from '@lexical/react/LexicalListPlugin';
import { MarkdownShortcutPlugin } from '@lexical/react/LexicalMarkdownShortcutPlugin';
import { OnChangePlugin } from '@lexical/react/LexicalOnChangePlugin';
import { RichTextPlugin } from '@lexical/react/LexicalRichTextPlugin';
import type { EditorState } from 'lexical';
import type { AnalysisSchema } from '@tomato/constants';
import { useState } from 'react';
import { $importMarkdownTemplate, parseTemplateState, TEMPLATE_MARKDOWN_TRANSFORMERS, TEMPLATE_NODES } from './jira-template-nodes';
import { RichTemplateToolbar } from './rich-template-toolbar';
import { TemplateAiBar } from './template-ai-bar';
import { PlaceholderMenuPlugin, PlaceholderTransformPlugin } from './template-placeholder-plugins';
import { TemplateSchemaContext } from './template-schema-context';

interface RichTemplateFieldProps {
  id: string;
  /** For the placeholder examples */
  schema: AnalysisSchema;
  /** Editor JSON, or Markdown of an older template; read once, the field keeps its own state */
  value: string;
  /** Gets the editor JSON, right away for Markdown */
  onChange: (value: string) => void;
  isInvalid?: boolean;
  labelledBy: string;
  describedBy?: string;
}

/** Rich text template: formats, colors, blocks; placeholders are blocks, `@` inserts one */
export function RichTemplateField({ id, schema, value, onChange, isInvalid = false, labelledBy, describedBy }: RichTemplateFieldProps) {
  const [initialConfig] = useState<InitialConfigType>(() => {
    const state = parseTemplateState(value);
    return {
      namespace: `jira-template-${id}`,
      nodes: TEMPLATE_NODES,
      onError: (error) => {
        throw error;
      },
      editorState: state ? JSON.stringify(state) : () => $importMarkdownTemplate(value),
      theme: {
        paragraph: 'm-0',
        heading: { h1: 'text-xl font-semibold', h2: 'text-lg font-semibold', h3: 'text-base font-semibold' },
        quote: 'border-l-2 pl-3 text-muted-foreground',
        list: { ul: 'list-disc pl-6', ol: 'list-decimal pl-6', nested: { listitem: 'list-none' } },
        code: 'block rounded-md bg-inset px-3 py-2 font-mono text-[0.9em] whitespace-pre-wrap',
        text: {
          bold: 'font-bold',
          italic: 'italic',
          underline: 'underline',
          strikethrough: 'line-through',
          underlineStrikethrough: 'underline line-through',
          code: 'rounded bg-inset px-1 font-mono text-[0.9em]',
        },
      },
    };
  });

  const [isAiOpen, setIsAiOpen] = useState(false);
  const [isAiRunning, setIsAiRunning] = useState(false);

  const change = (editorState: EditorState) => onChange(JSON.stringify(editorState.toJSON()));

  return (
    <TemplateSchemaContext value={schema}>
    <LexicalComposer initialConfig={initialConfig}>
      <div className="rounded-md border border-input shadow-xs focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-(--c-focus) has-[[aria-invalid=true]]:border-danger">
        {isAiOpen ? <TemplateAiBar onClose={() => setIsAiOpen(false)} onRunningChange={setIsAiRunning} /> : <RichTemplateToolbar onAiOpen={() => setIsAiOpen(true)} />}
        <div className="relative">
          <RichTextPlugin
            contentEditable={
              <ContentEditable
                id={id}
                ariaLabelledBy={labelledBy}
                ariaDescribedBy={describedBy}
                ariaInvalid={isInvalid}
                spellCheck={false}
                className="min-h-56 px-5 py-4 text-base leading-7 outline-none md:text-sm [&>*+*]:mt-3"
              />
            }
            ErrorBoundary={LexicalErrorBoundary}
          />
          {isAiRunning ? <div aria-hidden className="absolute inset-0 rounded-b-md bg-background/30" /> : null}
        </div>
        <HistoryPlugin />
        <ListPlugin />
        <MarkdownShortcutPlugin transformers={TEMPLATE_MARKDOWN_TRANSFORMERS} />
        <OnChangePlugin ignoreSelectionChange ignoreHistoryMergeTagChange={false} onChange={change} />
        <PlaceholderTransformPlugin isMultiline />
        <PlaceholderMenuPlugin />
      </div>
    </LexicalComposer>
    </TemplateSchemaContext>
  );
}
