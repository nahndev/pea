'use client';

import { useAgent, useAgentContext, useCopilotKit, useFrontendTool } from '@copilotkit/react-core/v2/headless';
import { $convertToMarkdownString } from '@lexical/markdown';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { AiProvider } from '@/shared/components/ai-provider';
import { getErrorMessage } from '@/shared/lib/error-messages';
import { AiAgent, ErrorCode } from '@tomato/constants';
import { Button, Input } from '@tomato/ui';
import type { LexicalEditor } from 'lexical';
import { ArrowUpIcon, SparklesIcon, XIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { z } from 'zod';
import { ISSUE_TEMPLATE_PLACEHOLDER_OPTIONS } from '../platforms.constants';
import { $importMarkdownTemplate, TEMPLATE_MARKDOWN_TRANSFORMERS } from './jira-template-nodes';

interface TemplateAiBarProps {
  onClose: () => void;
  /** True while AI is changing the template */
  onRunningChange: (isRunning: boolean) => void;
}

const PLACEHOLDERS = ISSUE_TEMPLATE_PLACEHOLDER_OPTIONS.map(({ value, description }) => `{{${value}}}: ${description}`);

const replaceTemplateParameters = z.object({ markdown: z.string().describe('The whole new template, Markdown with {{placeholder}} tokens') });

const readMarkdown = (editor: LexicalEditor) => editor.getEditorState().read(() => $convertToMarkdownString(TEMPLATE_MARKDOWN_TRANSFORMERS));

/** Replaces the toolbar while asking AI; the content is read only while AI runs */
export function TemplateAiBar(props: TemplateAiBarProps) {
  return (
    <AiProvider>
      <TemplateAiChat {...props} />
    </AiProvider>
  );
}

function TemplateAiChat({ onClose, onRunningChange }: TemplateAiBarProps) {
  const [editor] = useLexicalComposerContext();
  const { copilotkit } = useCopilotKit();
  const { agent } = useAgent({ agentId: AiAgent.TEMPLATE_EDITOR });
  const [prompt, setPrompt] = useState('');
  const [markdown, setMarkdown] = useState(() => readMarkdown(editor));
  const [isFailed, setIsFailed] = useState(false);

  useEffect(() => {
    if (!agent.isRunning) return;
    editor.setEditable(false);
    onRunningChange(true);
    return () => {
      editor.setEditable(true);
      onRunningChange(false);
    };
  }, [editor, agent.isRunning, onRunningChange]);

  useEffect(() => editor.registerUpdateListener(() => setMarkdown(readMarkdown(editor))), [editor]);

  useAgentContext({ description: 'The current template (Markdown)', value: markdown });
  useAgentContext({ description: 'The placeholders a template can use', value: PLACEHOLDERS });

  useFrontendTool(
    {
      name: 'replaceTemplate',
      description: 'Replaces the whole template with new Markdown',
      parameters: replaceTemplateParameters,
      handler: async ({ markdown: next }) => {
        editor.update(() => $importMarkdownTemplate(next));
        return 'Template replaced';
      },
    },
    [editor],
  );

  const reply = agent.messages
    .filter((message) => message.role === 'assistant' && typeof message.content === 'string' && message.content.trim())
    .at(-1)?.content;
  const errorMessage = isFailed ? getErrorMessage(ErrorCode.AI_REQUEST_FAILED) : null;

  const submit = async () => {
    const content = prompt.trim();
    if (!content || agent.isRunning) return;
    setPrompt('');
    setIsFailed(false);
    agent.addMessage({ id: crypto.randomUUID(), role: 'user', content });
    try {
      // Same agent; @ag-ui/client is installed twice (zod 3 and 4 peers)
      await copilotkit.runAgent({ agent: agent as unknown as Parameters<typeof copilotkit.runAgent>[0]['agent'] });
    } catch {
      setIsFailed(true);
    }
  };

  return (
    // Not a form: the template editor is inside the Jira form
    <div role="group" aria-label="Ask AI" className="m-2 flex h-10 min-w-0 items-center gap-1 rounded-full border border-primary px-1">
      {agent.isRunning ? (
        <div role="status" className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-full bg-primary-soft px-3 text-sm">
          <span aria-hidden className="size-2 shrink-0 animate-pulse rounded-full bg-warning" />
          <span className="truncate">Thinking…</span>
        </div>
      ) : (
        <>
          {errorMessage ? (
            <div role="alert" title={errorMessage} className="flex h-8 w-44 shrink-0 items-center gap-2 rounded-full bg-danger-soft px-3 text-sm text-danger-soft-foreground">
              <span aria-hidden className="size-2 shrink-0 rounded-full bg-danger" />
              <span className="truncate">{errorMessage}</span>
            </div>
          ) : (
            <SparklesIcon aria-hidden className="ml-2 size-4 shrink-0 text-primary" />
          )}
          <Input
            autoFocus
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                void submit();
              } else if (event.key === 'Escape') {
                event.stopPropagation();
                onClose();
              }
            }}
            placeholder={reply ? String(reply) : 'Ask AI to edit this template'}
            title={reply ? String(reply) : undefined}
            aria-label="Ask AI to edit this template"
            className="h-8 border-0 bg-transparent px-1 shadow-none [--c-focus:transparent]"
          />
          <Button type="button" size="icon-sm" className="rounded-full" aria-label="Send" disabled={!prompt.trim()} onClick={() => void submit()}>
            <ArrowUpIcon />
          </Button>
        </>
      )}
      <Button type="button" size="icon-sm" variant="ghost" intent="neutral" className="rounded-full" aria-label="Close AI" title="Close (Esc)" onClick={onClose}>
        <XIcon />
      </Button>
    </div>
  );
}
