'use client';

import { Badge, Skeleton, Tabs, TabsContent, TabsList, TabsTrigger } from '@tomato/ui';
import { ErrorState } from '@/shared/components/error-state';
import { ANALYSIS_SCHEMA_LABEL, analysisSchemaValues, DEFAULT_ANALYSIS_SCHEMA } from '@/shared/lib/analysis-schema.constants';
import { useJiraTemplates } from '../hooks/use-platforms';
import { JiraTemplateEditor } from './jira-template-editor';

interface JiraTemplatesViewProps {
  /** Of the platform project */
  issueTypes: string[];
}

/** One template per schema, shown under the `Create issues` feature */
export function JiraTemplatesView({ issueTypes }: JiraTemplatesViewProps) {
  const templates = useJiraTemplates();

  return (
    <div className="flex flex-col gap-4 rounded-md border bg-inset/40 p-4">
      <div className="flex flex-col gap-0.5">
        <p id="jira-templates-title" className="text-sm font-medium">
          Templates
        </p>
        <p className="text-xs text-muted-foreground">The Jira issue created for each schema. A schema without a template cannot be exported.</p>
      </div>
      {templates.error ? <ErrorState error={templates.error} /> : null}
      {templates.data ? (
        <Tabs defaultValue={DEFAULT_ANALYSIS_SCHEMA}>
          <TabsList aria-labelledby="jira-templates-title" className="flex-wrap">
            {analysisSchemaValues.map((schema) => (
              <TabsTrigger key={schema} value={schema}>
                {ANALYSIS_SCHEMA_LABEL[schema]}
                {templates.data.some((template) => template.schema === schema) ? <Badge>Saved</Badge> : null}
              </TabsTrigger>
            ))}
          </TabsList>
          {analysisSchemaValues.map((schema) => {
            const template = templates.data.find((item) => item.schema === schema);
            return (
              <TabsContent key={schema} value={schema} forceMount className="pt-4 data-[state=inactive]:hidden">
                <JiraTemplateEditor
                  key={template?.updatedAt ?? 'default'}
                  schema={schema}
                  schemaLabel={ANALYSIS_SCHEMA_LABEL[schema]}
                  template={template}
                  issueTypes={issueTypes}
                />
              </TabsContent>
            );
          })}
        </Tabs>
      ) : templates.error ? null : (
        <Skeleton className="h-96 w-full" />
      )}
    </div>
  );
}
