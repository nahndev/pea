"use client";

import { AddOnSwitches } from "@/modules/add-ons";
import { LogSourceSelect } from "@/modules/log-sources";
import { RepoSelect } from "@/modules/repos";
import { AnalysisSchemaSelect } from "@/shared/components/analysis-schema-select";
import { FieldError } from "@/shared/components/field-error";
import { Button, Input, Label } from "@tomato/ui";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import {
  JOB_ANALYSIS_SCHEMAS,
  type JobAnalysisSchema,
} from "../jobs.constants";

export interface TaskDraft {
  key: string;
  name: string;
  logSourceId: string;
  repoId: string;
  schema: JobAnalysisSchema;
  addOn?: string;
  title: string;
}

interface JobTaskFieldsProps {
  task: TaskDraft;
  index: number;
  count: number;
  errors: Record<string, string>;
  disabled?: boolean;
  onChange: (patch: Partial<TaskDraft>) => void;
  onMove: (offset: -1 | 1) => void;
  onRemove: () => void;
}

export function JobTaskFields({
  task,
  index,
  count,
  errors,
  disabled,
  onChange,
  onMove,
  onRemove,
}: JobTaskFieldsProps) {
  const fieldId = (field: string) => `tasks-${task.key}-${field}`;
  const errorOf = (field: string) => errors[`tasks.${index}.${field}`];
  const label = task.name.trim() || `Analysis ${index + 1}`;

  return (
    <fieldset
      className="flex flex-col gap-4 rounded-md border p-4"
      disabled={disabled}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col flex-1 gap-2">
          <Input
            id={fieldId("name")}
            value={task.name}
            onChange={(event) => onChange({ name: event.target.value })}
            maxLength={255}
            aria-invalid={Boolean(errorOf("name"))}
            aria-describedby={`${fieldId("name")}-error`}
          />
          <FieldError
            id={`${fieldId("name")}-error`}
            message={errorOf("name")}
          />
        </div>
        <div className="flex gap-1">
          <Button
            type="button"
            variant="ghost"
            intent="neutral"
            size="icon-sm"
            onClick={() => onMove(-1)}
            disabled={index === 0}
            aria-label={`Move ${label} up`}
          >
            <ArrowUp />
          </Button>
          <Button
            type="button"
            variant="ghost"
            intent="neutral"
            size="icon-sm"
            onClick={() => onMove(1)}
            disabled={index === count - 1}
            aria-label={`Move ${label} down`}
          >
            <ArrowDown />
          </Button>
          <Button
            type="button"
            variant="ghost"
            intent="danger"
            size="icon-sm"
            onClick={onRemove}
            disabled={count === 1}
            aria-label={`Remove ${label}`}
          >
            <Trash2 />
          </Button>
        </div>
      </div>
      <LogSourceSelect
        id={fieldId("logSourceId")}
        value={task.logSourceId}
        onChange={(logSourceId) => onChange({ logSourceId })}
        error={errorOf("logSourceId")}
        disabled={disabled}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <RepoSelect
          id={fieldId("repoId")}
          value={task.repoId}
          onChange={(repoId) => onChange({ repoId })}
          error={errorOf("repoId")}
          disabled={disabled}
        />
        <AnalysisSchemaSelect
          id={fieldId("schema")}
          value={task.schema}
          onChange={(schema) => onChange({ schema, addOn: undefined })}
          schemas={JOB_ANALYSIS_SCHEMAS}
          error={errorOf("schema")}
          disabled={disabled}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={fieldId("title")}>Title</Label>
        <Input
          id={fieldId("title")}
          value={task.title}
          onChange={(event) => onChange({ title: event.target.value })}
          maxLength={255}
          aria-invalid={Boolean(errorOf("title"))}
          aria-describedby={`${fieldId("title")}-hint ${fieldId("title")}-error`}
        />
        <p
          id={`${fieldId("title")}-hint`}
          className="text-xs text-muted-foreground"
        >
          <code>{"{date}"}</code> and <code>{"{time}"}</code> are replaced when
          the job runs.
        </p>
        <FieldError
          id={`${fieldId("title")}-error`}
          message={errorOf("title")}
        />
      </div>
      <AddOnSwitches
        schema={task.schema}
        value={task.addOn}
        onChange={(addOn) => onChange({ addOn })}
        disabled={disabled}
      />
    </fieldset>
  );
}
