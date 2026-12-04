import type { ReactNode } from 'react';

/**
 * Content of every screen, beside the sidebar: the width of the issues page, padding and the gap between sections.
 * A screen holding `[data-full-height]` fills its height on `lg`, and only its own areas scroll.
 */
export function PageContainer({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-[79.2rem] flex-col gap-6 px-4 py-8 md:px-10 lg:has-[[data-full-height]]:min-h-0 lg:has-[[data-full-height]]:flex-1 lg:has-[[data-full-height]]:pb-4">
      {children}
    </div>
  );
}
