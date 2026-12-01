import { AnalysisSchema } from '@tomato/constants';
import { AnalysisListView } from '@/modules/analyses';
import { NPlusOneTrendChart } from '@/modules/metrics';
import { RepoSchemaLayout } from '../repo-schema-layout';
import type { RepoSchemaPageProps } from './repo-schema-page.types';

export function NPlusOneSchemaPage({ repoId, params }: RepoSchemaPageProps) {
  return (
    <RepoSchemaLayout repoId={repoId} schema={AnalysisSchema.N_PLUS_ONE}>
      <NPlusOneTrendChart repoId={repoId} />
      <AnalysisListView repoId={repoId} schema={AnalysisSchema.N_PLUS_ONE} params={params} />
    </RepoSchemaLayout>
  );
}
