import { Theme } from '@tomato/constants';
import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import { AppShell } from '@/shared/components/app-shell';
import { SIDEBAR_COOKIE_NAME } from '@/shared/lib/sidebar.constants';
import { THEME_INIT_SCRIPT } from '@/shared/lib/theme.constants';
import { Providers } from './providers';
import './globals.css';

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

export const metadata: Metadata = {
  title: { default: 'Pea', template: '%s · Pea' },
  description: 'Performance analysis of your repositories',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const isSidebarOpen = (await cookies()).get(SIDEBAR_COOKIE_NAME)?.value !== 'false';

  return (
    <html lang="en" data-theme={Theme.TWILIGHT} className={`${geistSans.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-canvas font-sans">
        <Providers>
          <AppShell isSidebarOpen={isSidebarOpen}>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
