import type { Metadata } from 'next';
import { NetworkView } from '@/modules/network';
import { PageHeader } from '@/shared/components/page-header';
import { navSectionOf } from '@/shared/lib/navigation';

export const metadata: Metadata = { title: 'Network' };

export default function NetworkPage() {
  return (
    <>
      <PageHeader eyebrow={navSectionOf('/network')} title="Network" description="Download speed of the system to servers in other locations." />
      <NetworkView />
    </>
  );
}
