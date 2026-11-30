import { Badge } from '@tomato/ui';
import type { ComponentProps } from 'react';

type Intent = NonNullable<ComponentProps<typeof Badge>['intent']>;

export interface StatusStyle {
  label: string;
  intent: Intent;
}

interface StatusBadgeProps {
  style: StatusStyle;
  /** Leading dot in the intent color */
  hasDot?: boolean;
}

export function StatusBadge({ style, hasDot }: StatusBadgeProps) {
  return (
    <Badge intent={style.intent}>
      {hasDot ? <span aria-hidden className="size-1.5 rounded-full bg-current" /> : null}
      {style.label}
    </Badge>
  );
}
