'use client';

import { AutoFocusPlugin } from '@lexical/react/LexicalAutoFocusPlugin';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary';
import { PlainTextPlugin } from '@lexical/react/LexicalPlainTextPlugin';
import { cn } from '@tomato/ui';
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical';
import { TagColorPlugin } from './tag-color-plugin';
import { TagTokenNode } from './tag-token-node';
import { TimeTokenNode } from './time-token-node';
import { TitleTokenPlugin } from './title-token-plugin';

interface TodoTitleEditorProps {
  placeholder: string;
  initialValue?: string;
  /** Tag colors, by name */
  tagColors: ReadonlyMap<string, string>;
  className?: string;
  onChange: (text: string) => void;
  onSubmit: () => void;
  onCancel?: () => void;
  onBlur?: () => void;
}

/** One line; highlights the time info and the tags */
export function TodoTitleEditor({ placeholder, initialValue = '', tagColors, className, onChange, onSubmit, onCancel, onBlur }: TodoTitleEditorProps) {
  return (
    <LexicalComposer
      initialConfig={{
        namespace: 'todo-title',
        nodes: [TimeTokenNode, TagTokenNode],
        editorState: () => {
          const paragraph = $createParagraphNode();
          if (initialValue) paragraph.append($createTextNode(initialValue));
          $getRoot().append(paragraph);
        },
        onError: (error) => {
          throw error;
        },
      }}
    >
      <div className="relative min-w-0 flex-1">
        <PlainTextPlugin
          contentEditable={
            <ContentEditable
              aria-label="Todo"
              aria-placeholder={placeholder}
              placeholder={<span className="pointer-events-none absolute inset-x-3 top-1/2 -translate-y-1/2 truncate text-sm text-muted-foreground">{placeholder}</span>}
              className={cn('focus-ring h-9 w-full overflow-hidden rounded-md border border-input bg-transparent px-3 py-2 text-sm whitespace-pre text-foreground outline-none', className)}
            />
          }
          ErrorBoundary={LexicalErrorBoundary}
        />
        <AutoFocusPlugin defaultSelection="rootEnd" />
        <TitleTokenPlugin onChange={onChange} onSubmit={onSubmit} onCancel={onCancel} onBlur={onBlur} />
        <TagColorPlugin colors={tagColors} />
      </div>
    </LexicalComposer>
  );
}
