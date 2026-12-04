'use client';

// @refresh reset

import { LexicalComposer, type InitialConfigType } from '@lexical/react/LexicalComposer';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary';
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin';
import { OnChangePlugin } from '@lexical/react/LexicalOnChangePlugin';
import { PlainTextPlugin } from '@lexical/react/LexicalPlainTextPlugin';
import { $createParagraphNode, $getRoot, type EditorState } from 'lexical';
import type { AnalysisSchema } from '@tomato/constants';
import { useState } from 'react';
import { $appendTemplateText, TemplatePlaceholderNode } from './template-placeholder-node';
import { PlaceholderMenuPlugin, PlaceholderTransformPlugin } from './template-placeholder-plugins';
import { TemplateSchemaContext } from './template-schema-context';

interface PlaceholderFieldProps {
  id: string;
  /** For the placeholder examples */
  schema: AnalysisSchema;
  /** Template text with `{{placeholder}}` tokens; read once, the field keeps its own state */
  value: string;
  onChange: (value: string) => void;
  isInvalid?: boolean;
  labelledBy: string;
  describedBy?: string;
}

/** One line template field: placeholders are blocks, `@` inserts one */
export function PlaceholderField({ id, schema, value, onChange, isInvalid = false, labelledBy, describedBy }: PlaceholderFieldProps) {
  const [initialConfig] = useState<InitialConfigType>(() => ({
    namespace: `jira-template-${id}`,
    nodes: [TemplatePlaceholderNode],
    theme: { paragraph: 'm-0' },
    onError: (error) => {
      throw error;
    },
    editorState: () => {
      const paragraph = $createParagraphNode();
      $appendTemplateText(paragraph, value);
      $getRoot().append(paragraph);
    },
  }));

  const change = (editorState: EditorState) => editorState.read(() => onChange($getRoot().getTextContent()));

  return (
    <TemplateSchemaContext value={schema}>
    <LexicalComposer initialConfig={initialConfig}>
      <div className="relative">
        <PlainTextPlugin
          contentEditable={
            <ContentEditable
              id={id}
              ariaLabelledBy={labelledBy}
              ariaDescribedBy={describedBy}
              ariaInvalid={isInvalid}
              spellCheck={false}
              className="min-h-9 w-full rounded-md border border-input bg-transparent px-3 py-1.5 text-base leading-6 whitespace-pre-wrap shadow-xs outline-none focus-ring aria-invalid:border-danger md:text-sm"
            />
          }
          ErrorBoundary={LexicalErrorBoundary}
        />
        <HistoryPlugin />
        <OnChangePlugin ignoreSelectionChange onChange={change} />
        <PlaceholderTransformPlugin isMultiline={false} />
        <PlaceholderMenuPlugin />
      </div>
    </LexicalComposer>
    </TemplateSchemaContext>
  );
}
