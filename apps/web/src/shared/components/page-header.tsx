import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  /** Small label above the title, e.g. the menu section */
  eyebrow?: string;
  children?: ReactNode;
}

export function PageHeader({ title, description, eyebrow, children }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-1">
      {children}
      {eyebrow ? <p className="text-xs font-medium text-muted-foreground">{eyebrow}</p> : null}
      <h1 className="text-2xl font-semibold tracking-tight break-all">{title}</h1>
      {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
    </div>
  );
}
