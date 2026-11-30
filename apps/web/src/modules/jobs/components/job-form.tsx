'use client';

import { AnalysisSchema, JobTaskType, MAX_JOB_TASKS } from '@tomato/constants';
import type { JobView } from '@tomato/types';
import { Button, Input, Label, Switch } from '@tomato/ui';
import { Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ErrorState } from '@/shared/components/error-state';
import { FieldError } from '@/shared/components/field-error';
import { useCreateJob, useUpdateJob } from '../hooks/use-jobs';
import { DEFAULT_CRON_EXPRESSION, DEFAULT_TASK_TITLE, JOB_FIELD_ERRORS, type JobAnalysisSchema } from '../jobs.constants';
import { jobSchema } from '../jobs.schemas';
import { JobTaskFields, type TaskDraft } from './job-task-fields';

interface JobFormProps {
  job?: JobView;
}

const newTask = (position: number): TaskDraft => ({ key: crypto.randomUUID(), name: `Analysis ${position}`, logSourceId: '', repoId: '', schema: AnalysisSchema.API, title: DEFAULT_TASK_TITLE });

const toDrafts = (job?: JobView): TaskDraft[] =>
  job
    ? job.tasks.map(({ id, name, logSource, repo, schema, addOn, title }) => ({
        key: id,
        name,
        logSourceId: logSource.id,
        repoId: repo.id,
        schema: schema as JobAnalysisSchema,
        addOn: addOn ?? undefined,
        title,
      }))
    : [newTask(1)];

export function JobForm({ job }: JobFormProps) {
  const router = useRouter();
  const create = useCreateJob();
  const update = useUpdateJob(job?.id ?? '');
  const { isPending, error: requestError } = job ? update : create;
  const [isActive, setIsActive] = useState(job?.isActive ?? true);
  const [tasks, setTasks] = useState<TaskDraft[]>(() => toDrafts(job));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSaved, setIsSaved] = useState(false);

  const changeTasks = (next: (current: TaskDraft[]) => TaskDraft[]) => {
    setIsSaved(false);
    setTasks(next);
  };

  const moveTask = (index: number, offset: -1 | 1) =>
    changeTasks((current) => {
      const next = [...current];
      [next[index], next[index + offset]] = [next[index + offset]!, next[index]!];
      return next;
    });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaved(false);
    const form = new FormData(event.currentTarget);
    const parsed = jobSchema.safeParse({
      name: form.get('name'),
      cronExpression: form.get('cronExpression'),
      isActive,
      tasks: tasks.map(({ key: _, ...task }) => ({ ...task, type: JobTaskType.ANALYSIS })),
    });
    if (!parsed.success) {
      setFieldErrors(Object.fromEntries(parsed.error.issues.map(({ path, message }) => [path.join('.'), JOB_FIELD_ERRORS[message] ?? JOB_FIELD_ERRORS.invalid])));
      return;
    }
    setFieldErrors({});
    if (job) update.mutate(parsed.data, { onSuccess: () => setIsSaved(true) });
    else create.mutate(parsed.data, { onSuccess: ({ id }) => router.push(`/jobs/${id}`) });
  };

  return (
    <form onSubmit={submit} onChange={() => setIsSaved(false)} noValidate className="flex flex-col gap-5 rounded-lg border bg-card p-6 shadow-card">
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" defaultValue={job?.name} placeholder="Leaneo daily" maxLength={255} aria-invalid={Boolean(fieldErrors.name)} aria-describedby="name-error" required />
        <FieldError id="name-error" message={fieldErrors.name} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="cronExpression">Schedule</Label>
        <Input
          id="cronExpression"
          name="cronExpression"
          defaultValue={job?.cronExpression ?? DEFAULT_CRON_EXPRESSION}
          className="w-56 font-mono"
          aria-invalid={Boolean(fieldErrors.cronExpression)}
          aria-describedby="cronExpression-hint cronExpression-error"
          required
        />
        <p id="cronExpression-hint" className="text-xs text-muted-foreground">
          Cron expression in the API server time zone: minute, hour, day of month, month, day of week.
        </p>
        <FieldError id="cronExpression-error" message={fieldErrors.cronExpression} />
      </div>
      <div className="flex items-center gap-3">
        <Switch
          id="isActive"
          checked={isActive}
          onCheckedChange={(isChecked) => {
            setIsSaved(false);
            setIsActive(isChecked);
          }}
          disabled={isPending}
        />
        <Label htmlFor="isActive">Active</Label>
      </div>
      <div className="flex flex-col gap-3">
        <h2 className="text-sm font-medium">Analyses</h2>
        {tasks.map((task, index) => (
          <JobTaskFields
            key={task.key}
            task={task}
            index={index}
            count={tasks.length}
            errors={fieldErrors}
            disabled={isPending}
            onChange={(patch) => changeTasks((current) => current.map((item) => (item.key === task.key ? { ...item, ...patch } : item)))}
            onMove={(offset) => moveTask(index, offset)}
            onRemove={() => changeTasks((current) => current.filter(({ key }) => key !== task.key))}
          />
        ))}
        <FieldError id="tasks-error" message={fieldErrors.tasks} />
        <div>
          <Button type="button" variant="outlined" intent="neutral" size="sm" onClick={() => changeTasks((current) => [...current, newTask(current.length + 1)])} disabled={isPending || tasks.length >= MAX_JOB_TASKS}>
            <Plus />
            Add analysis
          </Button>
        </div>
      </div>
      {requestError ? <ErrorState error={requestError} title="Unable to save job" /> : null}
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Saving…' : job ? 'Save' : 'Add job'}
        </Button>
        {job ? null : (
          <Button type="button" variant="ghost" intent="neutral" onClick={() => router.back()} disabled={isPending}>
            Cancel
          </Button>
        )}
        {isSaved ? (
          <span role="status" className="text-xs text-muted-foreground">
            Saved
          </span>
        ) : null}
      </div>
    </form>
  );
}
