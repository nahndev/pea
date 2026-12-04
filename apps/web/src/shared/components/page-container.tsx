import type { ReactNode } from 'react';

/** Content of every screen, beside the sidebar: the width of the issues page, padding and the gap between sections */
export function PageContainer({ children }: { children: ReactNode }) {
  return <div className="mx-auto flex w-full max-w-[79.2rem] flex-col gap-6 px-4 py-8 md:px-10">{children}</div>;
}
