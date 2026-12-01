import { AnalysisSchema } from '@tomato/constants';
import type { ComponentType } from 'react';
import { ApiSchemaPage } from './api-schema-page';
import { BugSchemaPage } from './bug-schema-page';
import type { RepoSchemaPageProps } from './repo-schema-page.types';
import { FrontendSchemaPage } from './frontend-schema-page';
import { NPlusOneSchemaPage } from './n-plus-one-schema-page';
import { QuerySchemaPage } from './query-schema-page';

const SCHEMA_PAGE_BY_SCHEMA: Record<AnalysisSchema, ComponentType<RepoSchemaPageProps>> = {
  [AnalysisSchema.API]: ApiSchemaPage,
  [AnalysisSchema.QUERY]: QuerySchemaPage,
  [AnalysisSchema.BUG]: BugSchemaPage,
  [AnalysisSchema.FRONTEND]: FrontendSchemaPage,
  [AnalysisSchema.N_PLUS_ONE]: NPlusOneSchemaPage,
};

export function RepoSchemaPageBySchema({ schema, ...props }: RepoSchemaPageProps & { schema: AnalysisSchema }) {
  const SchemaPage = SCHEMA_PAGE_BY_SCHEMA[schema];
  return <SchemaPage {...props} />;
}
