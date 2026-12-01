import type { Metadata } from 'next';
import { JiraSettingsView } from '@/modules/platforms';
import { Breadcrumbs } from '@/shared/components/breadcrumbs';
import { PageHeader } from '@/shared/components/page-header';

export const metadata: Metadata = { title: 'Jira' };

export default function JiraPage() {
  return (
    <>
      <PageHeader title="Jira" description="Connect a Jira Cloud site to create Jira issues from the issues page.">
        <Breadcrumbs entries={[{ label: 'Third-party platform', href: '/platforms' }, { label: 'Jira' }]} />
      </PageHeader>
      <JiraSettingsView />
    </>
  );
}
