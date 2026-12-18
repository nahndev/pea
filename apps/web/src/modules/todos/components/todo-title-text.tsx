'use client';

import type { ReactNode } from 'react';
import { useTodoTags } from '../hooks/use-todos';
import { findTagTokens, getTagStyle } from '../todo-title';

/** The title with its `#tags` as colored labels */
export function TodoTitleText({ title }: { title: string }) {
  const { colors } = useTodoTags();
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const tag of findTagTokens(title)) {
    parts.push(
      title.slice(cursor, tag.start),
      <span key={tag.start} className="rounded-sm bg-muted px-1 text-muted-foreground" style={getTagStyle(colors.get(tag.name))}>
        {title.slice(tag.start, tag.end)}
      </span>,
    );
    cursor = tag.end;
  }
  parts.push(title.slice(cursor));
  return parts;
}
