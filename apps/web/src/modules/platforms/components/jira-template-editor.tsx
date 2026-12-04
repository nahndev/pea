"use client";

import { ErrorState } from "@/shared/components/error-state";
import { FieldError } from "@/shared/components/field-error";
import type { AnalysisSchema } from "@tomato/constants";
import type { JiraTemplateView } from "@tomato/types";
import {
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@tomato/ui";
import { CheckIcon } from "lucide-react";
import { useState, type KeyboardEvent } from "react";
import {
  useFindJiraIssue,
  useRemoveJiraTemplate,
  useSaveJiraTemplate,
} from "../hooks/use-platforms";
import {
  DEFAULT_JIRA_TEMPLATE,
  JIRA_FIELD_ERRORS,
} from "../platforms.constants";
import { jiraTemplateSchema } from "../platforms.schemas";
import { LabelsInput } from "./labels-input";
import { PlaceholderField } from "./placeholder-field";
import { RichTemplateField } from "./rich-template-field";

interface JiraTemplateEditorProps {
  schema: AnalysisSchema;
  schemaLabel: string;
  template?: JiraTemplateView;
  /** Of the platform project */
  issueTypes: string[];
}

type FieldErrors = Record<string, string>;

const toFieldErrors = (
  issues: { path: PropertyKey[]; message: string }[],
): FieldErrors =>
  Object.fromEntries(
    issues.map(({ path, message }) => [
      String(path[0]),
      JIRA_FIELD_ERRORS[message] ?? JIRA_FIELD_ERRORS.invalid,
    ]),
  );

/** The Jira issue of one schema; inside the Jira form, so it saves on its own button */
export function JiraTemplateEditor({
  schema,
  schemaLabel,
  template,
  issueTypes,
}: JiraTemplateEditorProps) {
  const save = useSaveJiraTemplate(schema);
  const remove = useRemoveJiraTemplate(schema);
  const epic = useFindJiraIssue();
  const [summary, setSummary] = useState(
    template?.summary ?? DEFAULT_JIRA_TEMPLATE.summary,
  );
  const [description, setDescription] = useState(
    template?.description ?? DEFAULT_JIRA_TEMPLATE.description,
  );
  const [issueType, setIssueType] = useState(template?.issueType ?? "");
  const [labels, setLabels] = useState<string[]>(template?.labels ?? []);
  const [parentKey, setParentKey] = useState(template?.parentKey ?? "");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isSaved, setIsSaved] = useState(false);

  const issueTypeOptions =
    issueType && !issueTypes.includes(issueType)
      ? [...issueTypes, issueType]
      : issueTypes;
  const idOf = (field: string) => `${schema}-${field}`;

  const changed =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setIsSaved(false);
      setter(value);
    };

  const changeParentKey = (value: string) => {
    changed(setParentKey)(value.toUpperCase());
    epic.reset();
  };

  const verifyEpic = () => {
    const key = parentKey.trim();
    if (key) epic.mutate(key);
  };

  const epicKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    verifyEpic();
  };

  const submit = () => {
    setIsSaved(false);
    const parsed = jiraTemplateSchema.safeParse({
      summary,
      description,
      issueType,
      labels,
      parentKey,
    });
    if (!parsed.success) {
      setFieldErrors(toFieldErrors(parsed.error.issues));
      return;
    }
    setFieldErrors({});
    save.mutate(parsed.data, { onSuccess: () => setIsSaved(true) });
  };

  return (
    <div
      role="group"
      aria-label={`${schemaLabel} template`}
      className="flex flex-col gap-5"
      onKeyDown={(e) => e.stopPropagation()}
    >
      <p className="text-xs text-muted-foreground">
        {template
          ? `Export to Jira builds ${schemaLabel} issues from this template.`
          : `Save to export ${schemaLabel} issues to Jira.`}{" "}
        Type <kbd className="rounded border px-1 font-mono">@</kbd> to insert a
        field of the exported issue.
      </p>

      <div className="flex flex-col gap-2">
        <Label id={idOf("summary-label")} htmlFor={idOf("summary")}>
          Summary
        </Label>
        <PlaceholderField
          id={idOf("summary")}
          schema={schema}
          value={summary}
          onChange={changed(setSummary)}
          isInvalid={Boolean(fieldErrors.summary)}
          labelledBy={idOf("summary-label")}
          describedBy={idOf("summary-error")}
        />
        <FieldError id={idOf("summary-error")} message={fieldErrors.summary} />
      </div>

      <div className="flex flex-col gap-2">
        <Label id={idOf("description-label")} htmlFor={idOf("description")}>
          Description
        </Label>
        <RichTemplateField
          id={idOf("description")}
          schema={schema}
          value={description}
          onChange={changed(setDescription)}
          isInvalid={Boolean(fieldErrors.description)}
          labelledBy={idOf("description-label")}
          describedBy={idOf("description-error")}
        />
        <FieldError
          id={idOf("description-error")}
          message={fieldErrors.description}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor={idOf("issueType")}>Issue type</Label>
          <Select
            value={issueType}
            onValueChange={changed(setIssueType)}
            disabled={issueTypeOptions.length === 0}
          >
            <SelectTrigger
              id={idOf("issueType")}
              className="w-full"
              aria-invalid={Boolean(fieldErrors.issueType)}
              aria-describedby={idOf("issueType-error")}
            >
              <SelectValue placeholder="Pick an issue type" />
            </SelectTrigger>
            <SelectContent>
              {issueTypeOptions.map((type) => (
                <SelectItem key={type} value={type}>
                  {type}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError
            id={idOf("issueType-error")}
            message={fieldErrors.issueType}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={idOf("parentKey")}>Epic</Label>
          <div className="flex gap-2">
            <Input
              id={idOf("parentKey")}
              value={parentKey}
              onChange={(event) => changeParentKey(event.target.value)}
              onKeyDown={epicKeyDown}
              placeholder="PROJ-123"
              aria-invalid={Boolean(fieldErrors.parentKey)}
              aria-describedby={`${idOf("parentKey-status")} ${idOf("parentKey-error")}`}
            />
            <Button
              type="button"
              variant="outlined"
              intent="neutral"
              onClick={verifyEpic}
              disabled={!parentKey.trim() || epic.isPending}
            >
              {epic.data ? <CheckIcon /> : null}
              {epic.isPending ? "Verifying…" : "Verify"}
            </Button>
          </div>
          <p
            id={idOf("parentKey-status")}
            role="status"
            className="text-xs text-muted-foreground"
          >
            {epic.data
              ? `${epic.data.key}: ${epic.data.summary} (${epic.data.issueType})`
              : "Optional parent issue of the created Jira issues."}
          </p>
          {epic.error ? (
            <ErrorState error={epic.error} title="Unable to verify the epic" />
          ) : null}
          <FieldError
            id={idOf("parentKey-error")}
            message={fieldErrors.parentKey}
          />
        </div>

        <div className="flex flex-col gap-2 sm:col-span-2">
          <Label htmlFor={idOf("labels")}>Labels</Label>
          <LabelsInput
            id={idOf("labels")}
            value={labels}
            onChange={changed(setLabels)}
            placeholder={`${schema.toLowerCase()}, performance`}
            isInvalid={Boolean(fieldErrors.labels)}
            describedBy={`${idOf("labels-hint")} ${idOf("labels-error")}`}
          />
          <p id={idOf("labels-hint")} className="text-xs text-muted-foreground">
            Enter adds a label. Jira labels cannot contain spaces.
          </p>
          <FieldError id={idOf("labels-error")} message={fieldErrors.labels} />
        </div>
      </div>

      {save.error ? (
        <ErrorState error={save.error} title="Unable to save the template" />
      ) : null}
      {remove.error ? (
        <ErrorState
          error={remove.error}
          title="Unable to remove the template"
        />
      ) : null}
      <div className="flex items-center gap-3">
        <Button
          type="button"
          onClick={submit}
          disabled={save.isPending || remove.isPending}
        >
          {save.isPending ? "Saving…" : "Save template"}
        </Button>
        {template ? (
          <Button
            type="button"
            variant="outlined"
            intent="neutral"
            onClick={() => remove.mutate()}
            disabled={save.isPending || remove.isPending}
            title={`Without a template, ${schemaLabel} issues cannot be exported to Jira`}
          >
            {remove.isPending ? "Removing…" : "Remove template"}
          </Button>
        ) : null}
        {isSaved ? (
          <span role="status" className="text-xs text-muted-foreground">
            Saved
          </span>
        ) : null}
      </div>
    </div>
  );
}
