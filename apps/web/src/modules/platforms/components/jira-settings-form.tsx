'use client';

import { PlatformFeature } from '@tomato/constants';
import type { JiraPlatformView, JiraProject } from '@tomato/types';
import { Button, Checkbox, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Switch } from '@tomato/ui';
import { CheckIcon, PlugZapIcon } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ErrorState } from '@/shared/components/error-state';
import { FieldError } from '@/shared/components/field-error';
import { useAutoSave } from '../hooks/use-auto-save';
import { useCheckJiraConnection, useJiraProjects, useSaveJiraPlatform } from '../hooks/use-platforms';
import { JIRA_API_TOKEN_URL, JIRA_FIELD_ERRORS, PLATFORM_FEATURE_OPTIONS } from '../platforms.constants';
import { jiraConnectionSchema, jiraPlatformSchema } from '../platforms.schemas';
import { AutoSaveStatus } from './auto-save-status';
import { JiraTemplatesView } from './jira-templates-view';

interface JiraSettingsFormProps {
  platform: JiraPlatformView;
}

type FieldErrors = Record<string, string>;

const toFieldErrors = (issues: { path: PropertyKey[]; message: string }[]): FieldErrors =>
  Object.fromEntries(issues.map(({ path, message }) => [String(path[0]), JIRA_FIELD_ERRORS[message] ?? JIRA_FIELD_ERRORS.invalid]));

const pickTouched = (errors: FieldErrors, touched: Set<string>): FieldErrors => Object.fromEntries(Object.entries(errors).filter(([field]) => touched.has(field)));

export function JiraSettingsForm({ platform }: JiraSettingsFormProps) {
  const save = useSaveJiraPlatform();
  const check = useCheckJiraConnection();
  const [url, setUrl] = useState(platform.url);
  const [email, setEmail] = useState(platform.email);
  const [apiToken, setApiToken] = useState('');
  const [isActive, setIsActive] = useState(platform.isConfigured ? platform.isActive : true);
  const [features, setFeatures] = useState<PlatformFeature[]>(platform.features);
  const [projectKey, setProjectKey] = useState(platform.projectKey);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isSaved, setIsSaved] = useState(false);
  const [isInvalid, setIsInvalid] = useState(false);
  const [touched, setTouched] = useState<Set<string>>(() => new Set());
  const [revision, setRevision] = useState(0);
  /** The block whose edit is saving, which shows the status */
  const [isFeaturesChanged, setIsFeaturesChanged] = useState(false);

  const savedProjects = useJiraProjects(platform);
  const projects: JiraProject[] =
    check.data?.projects ?? savedProjects.data ?? (platform.projectKey ? [{ key: platform.projectKey, name: platform.projectKey, issueTypes: [] }] : []);
  const issueTypes = projects.find(({ key }) => key === projectKey)?.issueTypes ?? [];
  const isLoaded = Boolean(check.data);

  const markChanged = (field: string) => {
    setIsSaved(false);
    setIsFeaturesChanged(field === 'features');
    setTouched((current) => (current.has(field) ? current : new Set(current).add(field)));
    setRevision((current) => current + 1);
  };

  const changed = <T,>(field: string, setter: (value: T) => void) => (value: T) => {
    markChanged(field);
    setter(value);
  };

  const testConnection = () => {
    const parsed = jiraConnectionSchema.safeParse({ url, email, apiToken });
    if (!parsed.success) {
      setFieldErrors(toFieldErrors(parsed.error.issues));
      return;
    }
    setFieldErrors({});
    check.mutate(parsed.data);
  };

  const toggleFeature = (feature: PlatformFeature, isChecked: boolean) => {
    markChanged('features');
    setFeatures((current) => (isChecked ? [...current, feature] : current.filter((item) => item !== feature)));
  };

  /** Shows the errors of the touched fields, or of all when submitted */
  const persist = (isSubmitted = false) => {
    const parsed = jiraPlatformSchema.safeParse({ url, email, apiToken, isActive, features, projectKey });
    const errors = parsed.success ? {} : toFieldErrors(parsed.error.issues);
    if (!platform.hasApiToken && !apiToken.trim()) errors.apiToken = JIRA_FIELD_ERRORS.required;
    setFieldErrors(isSubmitted ? errors : pickTouched(errors, touched));
    const isValid = parsed.success && Object.keys(errors).length === 0;
    setIsInvalid(!isValid);
    if (!isValid) return;
    save.mutate(parsed.data, {
      onSuccess: (_, input) => {
        setApiToken((current) => (current.trim() === (input.apiToken ?? '') ? '' : current));
        setIsSaved(true);
      },
    });
  };

  const { cancel } = useAutoSave(revision, persist);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    cancel();
    persist(true);
  };

  const saveStatus = (
    <>
      {save.error ? <ErrorState error={save.error} title="Unable to save Jira" /> : null}
      <AutoSaveStatus isSaving={save.isPending} isSaved={isSaved} isInvalid={isInvalid} />
    </>
  );

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6">
      <section aria-labelledby="jira-setup-title" className="flex flex-col gap-6 rounded-lg border bg-card p-6 shadow-card">
        <h2 id="jira-setup-title" className="text-base font-semibold">
          Setup
        </h2>
        <div className="flex items-start gap-3">
          <Switch id="isActive" checked={isActive} onCheckedChange={changed('isActive', setIsActive)} aria-describedby="isActive-hint" />
          <div className="flex flex-col gap-0.5">
            <Label htmlFor="isActive">Active</Label>
            <p id="isActive-hint" className="text-xs text-muted-foreground">
              Turned off, no feature below is offered, but the settings are kept.
            </p>
          </div>
        </div>

        <fieldset className="flex flex-col gap-5">
          <legend className="mb-3 text-sm font-medium">Connection</legend>
          <div className="flex flex-col gap-2">
            <Label htmlFor="url">Site URL</Label>
            <Input
              id="url"
              type="url"
              value={url}
              onChange={(event) => changed('url', setUrl)(event.target.value)}
              placeholder="https://your-site.atlassian.net"
              aria-invalid={Boolean(fieldErrors.url)}
              aria-describedby="url-error"
              required
            />
            <FieldError id="url-error" message={fieldErrors.url} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="off"
              value={email}
              onChange={(event) => changed('email', setEmail)(event.target.value)}
              placeholder="you@company.com"
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby="email-error"
              required
            />
            <FieldError id="email-error" message={fieldErrors.email} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="apiToken">API token</Label>
            <Input
              id="apiToken"
              type="password"
              autoComplete="new-password"
              value={apiToken}
              onChange={(event) => changed('apiToken', setApiToken)(event.target.value)}
              placeholder={platform.hasApiToken ? 'Saved. Leave empty to keep it' : undefined}
              aria-invalid={Boolean(fieldErrors.apiToken)}
              aria-describedby="apiToken-hint apiToken-error"
            />
            <p id="apiToken-hint" className="text-xs text-muted-foreground">
              Create one in your{' '}
              <a href={JIRA_API_TOKEN_URL} target="_blank" rel="noreferrer" className="underline focus-ring rounded-sm">
                Atlassian account
              </a>
              . It is stored encrypted and never shown again; enter it again after changing the URL or email.
            </p>
            <FieldError id="apiToken-error" message={fieldErrors.apiToken} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" variant="outlined" intent="neutral" onClick={testConnection} disabled={check.isPending}>
              {isLoaded ? <CheckIcon /> : <PlugZapIcon />}
              {check.isPending ? 'Connecting…' : 'Test connection'}
            </Button>
            {isLoaded ? (
              <span role="status" className="text-xs text-muted-foreground">
                Connected: <span className="tabular-nums">{check.data?.projects.length}</span> projects
              </span>
            ) : null}
          </div>
          {check.error ? <ErrorState error={check.error} title="Unable to connect to Jira" /> : null}
        </fieldset>

        <fieldset className="flex flex-col gap-5">
          <legend className="mb-1 text-sm font-medium">Project</legend>
          <p className="text-xs text-muted-foreground">{projects.length > 1 ? 'Where exported issues are created.' : 'Test the connection to list the projects.'}</p>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="projectKey">Jira project</Label>
              <Select value={projectKey} onValueChange={changed('projectKey', setProjectKey)} disabled={projects.length === 0}>
                <SelectTrigger id="projectKey" className="w-full" aria-invalid={Boolean(fieldErrors.projectKey)} aria-describedby="projectKey-error">
                  <SelectValue placeholder="Pick a project" />
                </SelectTrigger>
                <SelectContent>
                  {projects.map(({ key, name }) => (
                    <SelectItem key={key} value={key}>
                      {name === key ? key : `${name} (${key})`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError id="projectKey-error" message={fieldErrors.projectKey} />
            </div>
          </div>
        </fieldset>
        {isFeaturesChanged ? null : saveStatus}
      </section>

      <section aria-labelledby="jira-features-title" className="flex flex-col gap-3 rounded-lg border bg-card p-6 shadow-card">
        <h2 id="jira-features-title" className="mb-3 text-base font-semibold">
          Features
        </h2>
        {PLATFORM_FEATURE_OPTIONS.map(({ value, label, description }) => (
          <div key={value} className="flex items-start gap-3">
            <Checkbox
              id={`feature-${value}`}
              checked={features.includes(value)}
              onCheckedChange={(checked) => toggleFeature(value, checked === true)}
              aria-describedby={`feature-${value}-hint`}
            />
            <div className="flex flex-col gap-0.5">
              <Label htmlFor={`feature-${value}`}>
                {label} <code className="text-xs font-normal text-muted-foreground">{value}</code>
              </Label>
              <p id={`feature-${value}-hint`} className="text-xs text-muted-foreground">
                {description}
              </p>
            </div>
          </div>
        ))}
        {features.includes(PlatformFeature.ISSUE_CREATE) ? <JiraTemplatesView issueTypes={issueTypes} /> : null}
        {isFeaturesChanged ? saveStatus : null}
      </section>
    </form>
  );
}
