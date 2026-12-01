'use client';

import { AnalysisSchema, JobTaskType, JobTriggerType, MAX_JOB_OFFSET_DAYS, MAX_JOB_OFFSET_HOURS, MAX_JOB_TASKS } from '@tomato/constants';
import type { JobView } from '@tomato/types';
import { Button, Input, Label } from '@tomato/ui';
import { Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ErrorState } from '@/shared/components/error-state';
import { FieldError } from '@/shared/components/field-error';
import { useCreateJob, useUpdateJob } from '../hooks/use-jobs';
import { canRunManually, cronTriggersOf } from '../job-triggers';
import { DEFAULT_CRON_EXPRESSION, DEFAULT_TASK_TITLE, JOB_FIELD_ERRORS } from '../jobs.constants';
import { jobSchema } from '../jobs.schemas';
import { JobTaskFields, type TaskDraft } from './job-task-fields';
import { type CronDraft, JobTriggerFields } from './job-trigger-fields';

interface JobFormProps {
  job?: JobView;
}

const newTask = (position: number): TaskDraft => ({ key: crypto.randomUUID(), name: `Analysis ${position}`, resourceId: '', repoId: '', schema: AnalysisSchema.API, title: DEFAULT_TASK_TITLE });

const newCron = (): CronDraft => ({ key: crypto.randomUUID(), cronExpression: DEFAULT_CRON_EXPRESSION, isActive: true });

const toCronDrafts = (job?: JobView): CronDraft[] =>
  job ? cronTriggersOf(job).map(({ cronExpression, isActive }) => ({ key: crypto.randomUUID(), cronExpression, isActive })) : [newCron()];

/** Empty counts as 0; anything else not a number fails validation */
const toOffset = (value: FormDataEntryValue | null) => (value === null || String(value).trim() === '' ? 0 : Number(value));

const toDrafts = (job?: JobView): TaskDraft[] =>
  job
    ? job.tasks.map(({ id, name, resource, repo, schema, addOn, title }) => ({
        key: id,
        name,
        resourceId: resource.id,
        repoId: repo.id,
        schema: schema as AnalysisSchema,
        addOn: addOn ?? undefined,
        title,
      }))
    : [newTask(1)];

export function JobForm({ job }: JobFormProps) {
  const router = useRouter();
  const create = useCreateJob();
  const update = useUpdateJob(job?.id ?? '');
  const { isPending, error: requestError } = job ? update : create;
  const [crons, setCrons] = useState<CronDraft[]>(() => toCronDrafts(job));
  const [isManualActive, setIsManualActive] = useState(job ? canRunManually(job) : true);
  const [tasks, setTasks] = useState<TaskDraft[]>(() => toDrafts(job));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSaved, setIsSaved] = useState(false);

  const changeCrons = (next: (current: CronDraft[]) => CronDraft[]) => {
    setIsSaved(false);
    setCrons(next);
  };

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
      triggers: [
        ...crons.map(({ cronExpression, isActive }) => ({ type: JobTriggerType.CRON, cronExpression, isActive })),
        { type: JobTriggerType.MANUAL, isActive: isManualActive },
      ],
      offsetDay: toOffset(form.get('offsetDay')),
      offsetTime: toOffset(form.get('offsetTime')),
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
      <JobTriggerFields
        crons={crons}
        isManualActive={isManualActive}
        errors={fieldErrors}
        disabled={isPending}
        onCronsChange={changeCrons}
        onManualChange={(isActive) => {
          setIsSaved(false);
          setIsManualActive(isActive);
        }}
        onAddCron={() => changeCrons((current) => [...current, newCron()])}
      />
      <fieldset className="flex flex-col gap-2" disabled={isPending}>
        <legend className="mb-2 text-sm font-medium">Log date offset</legend>
        <div className="flex flex-wrap gap-4">
          {(
            [
              ['offsetDay', 'Days', job?.offsetDay, MAX_JOB_OFFSET_DAYS],
              ['offsetTime', 'Hours', job?.offsetTime, MAX_JOB_OFFSET_HOURS],
            ] as const
          ).map(([field, label, value, max]) => (
            <div key={field} className="flex flex-col gap-2">
              <Label htmlFor={field}>{label}</Label>
              <Input
                id={field}
                name={field}
                type="number"
                step={1}
                min={-max}
                max={max}
                defaultValue={value ?? 0}
                className="w-28 tabular-nums"
                aria-invalid={Boolean(fieldErrors[field])}
                aria-describedby={`offset-hint ${field}-error`}
              />
              <FieldError id={`${field}-error`} message={fieldErrors[field]} />
            </div>
          ))}
        </div>
        <p id="offset-hint" className="text-xs text-muted-foreground">
          {'{date}'} and {'{time}'} are the run time plus these offsets: -1 day reads yesterday&apos;s log, e.g. Run on the 20th with -2 days reads the 18th.
        </p>
      </fieldset>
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
