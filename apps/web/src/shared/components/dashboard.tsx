import { Permission } from '@tomato/constants';
import { RequirePermission } from '@/modules/auth';
import { NetworkView } from '@/modules/network';
import { PageHeader } from './page-header';

export function Dashboard({ networkPage }: { networkPage: number }) {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Dashboard" />
      <RequirePermission permission={Permission.MANAGER_NETWORK}>
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold tracking-tight">Network</h2>
          <NetworkView page={networkPage} />
        </section>
      </RequirePermission>
    </div>
  );
}
