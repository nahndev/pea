'use client';

import type { PlatformFeature } from '@tomato/constants';
import type { JiraPlatformView, JiraProject } from '@tomato/types';
import { Button, Checkbox, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Switch } from '@tomato/ui';
import { CheckIcon, PlugZapIcon } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ErrorState } from '@/shared/components/error-state';
import { FieldError } from '@/shared/components/field-error';
import { useCheckJiraConnection, useSaveJiraPlatform } from '../hooks/use-platforms';
import { JIRA_API_TOKEN_URL, JIRA_FIELD_ERRORS, PLATFORM_FEATURE_OPTIONS } from '../platforms.constants';
import { jiraConnectionSchema, jiraPlatformSchema } from '../platforms.schemas';

interface JiraSettingsFormProps {
  platform: JiraPlatformView;
}

type FieldErrors = Record<string, string>;

const toFieldErrors = (issues: { path: PropertyKey[]; message: string }[]): FieldErrors =>
  Object.fromEntries(issues.map(({ path, message }) => [String(path[0]), JIRA_FIELD_ERRORS[message] ?? JIRA_FIELD_ERRORS.invalid]));

export function JiraSettingsForm({ platform }: JiraSettingsFormProps) {
  const save = useSaveJiraPlatform();
  const check = useCheckJiraConnection();
  const [url, setUrl] = useState(platform.url);
  const [email, setEmail] = useState(platform.email);
  const [apiToken, setApiToken] = useState('');
  const [isActive, setIsActive] = useState(platform.isConfigured ? platform.isActive : true);
  const [features, setFeatures] = useState<PlatformFeature[]>(platform.features);
  const [projectKey, setProjectKey] = useState(platform.projectKey);
  const [issueType, setIssueType] = useState(platform.issueType);
  const [labels, setLabels] = useState(platform.labels.join(', '));
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isSaved, setIsSaved] = useState(false);

  const projects: JiraProject[] = check.data?.projects ?? (platform.projectKey ? [{ key: platform.projectKey, name: platform.projectKey, issueTypes: [platform.issueType] }] : []);
  const issueTypes = projects.find(({ key }) => key === projectKey)?.issueTypes ?? [];
  const isLoaded = Boolean(check.data);

  const changed = <T,>(setter: (value: T) => void) => (value: T) => {
    setIsSaved(false);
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

  const pickProject = (key: string) => {
    setIsSaved(false);
    setProjectKey(key);
    const types = projects.find((project) => project.key === key)?.issueTypes ?? [];
    if (!types.includes(issueType)) setIssueType(types[0] ?? '');
  };

  const toggleFeature = (feature: PlatformFeature, isChecked: boolean) => {
    setIsSaved(false);
    setFeatures((current) => (isChecked ? [...current, feature] : current.filter((item) => item !== feature)));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaved(false);
    const parsed = jiraPlatformSchema.safeParse({ url, email, apiToken, isActive, features, projectKey, issueType, labels });
    const errors = parsed.success ? {} : toFieldErrors(parsed.error.issues);
    if (!platform.hasApiToken && !apiToken.trim()) errors.apiToken = JIRA_FIELD_ERRORS.required;
    setFieldErrors(errors);
    if (!parsed.success || Object.keys(errors).length > 0) return;
    save.mutate(parsed.data, {
      onSuccess: () => {
        setApiToken('');
        setIsSaved(true);
      },
    });
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6 rounded-lg border bg-card p-6 shadow-card">
      <div className="flex items-start gap-3">
        <Switch id="isActive" checked={isActive} onCheckedChange={changed(setIsActive)} aria-describedby="isActive-hint" />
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
            onChange={(event) => changed(setUrl)(event.target.value)}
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
            onChange={(event) => changed(setEmail)(event.target.value)}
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
            onChange={(event) => changed(setApiToken)(event.target.value)}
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
        <legend className="mb-1 text-sm font-medium">New Jira issues</legend>
        <p className="text-xs text-muted-foreground">{isLoaded ? 'Pick where exported issues are created.' : 'Test the connection to list the projects and issue types.'}</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="projectKey">Project</Label>
            <Select value={projectKey} onValueChange={pickProject} disabled={projects.length === 0}>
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
          <div className="flex flex-col gap-2">
            <Label htmlFor="issueType">Issue type</Label>
            <Select value={issueType} onValueChange={changed(setIssueType)} disabled={issueTypes.length === 0}>
              <SelectTrigger id="issueType" className="w-full" aria-invalid={Boolean(fieldErrors.issueType)} aria-describedby="issueType-error">
                <SelectValue placeholder="Pick an issue type" />
              </SelectTrigger>
              <SelectContent>
                {issueTypes.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError id="issueType-error" message={fieldErrors.issueType} />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="labels">Labels</Label>
          <Input
            id="labels"
            value={labels}
            onChange={(event) => changed(setLabels)(event.target.value)}
            placeholder="performance, pea"
            aria-invalid={Boolean(fieldErrors.labels)}
            aria-describedby="labels-hint labels-error"
          />
          <p id="labels-hint" className="text-xs text-muted-foreground">
            Separated by commas or spaces. Added to every created Jira issue.
          </p>
          <FieldError id="labels-error" message={fieldErrors.labels} />
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-sm font-medium">Features</legend>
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
      </fieldset>

      {save.error ? <ErrorState error={save.error} title="Unable to save Jira" /> : null}
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? 'Saving…' : 'Save'}
        </Button>
        {isSaved ? (
          <span role="status" className="text-xs text-muted-foreground">
            Saved
          </span>
        ) : null}
      </div>
    </form>
  );
}
