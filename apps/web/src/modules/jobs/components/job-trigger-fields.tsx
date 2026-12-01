'use client';

import { MAX_JOB_TRIGGERS } from '@tomato/constants';
import { Button, Input, Label, Switch } from '@tomato/ui';
import { Plus, Trash2 } from 'lucide-react';
import { FieldError } from '@/shared/components/field-error';
import { describeCron } from '../cron-description';

export interface CronDraft {
  key: string;
  cronExpression: string;
  isActive: boolean;
}

interface JobTriggerFieldsProps {
  crons: CronDraft[];
  isManualActive: boolean;
  /** Keyed `triggers.<index>.<field>`, crons first */
  errors: Record<string, string>;
  disabled?: boolean;
  onCronsChange: (next: (current: CronDraft[]) => CronDraft[]) => void;
  onManualChange: (isActive: boolean) => void;
  onAddCron: () => void;
}

export function JobTriggerFields({ crons, isManualActive, errors, disabled, onCronsChange, onManualChange, onAddCron }: JobTriggerFieldsProps) {
  const patch = (key: string, value: Partial<CronDraft>) => onCronsChange((current) => current.map((cron) => (cron.key === key ? { ...cron, ...value } : cron)));

  return (
    <fieldset className="flex flex-col gap-3" disabled={disabled}>
      <legend className="mb-3 text-sm font-medium">Triggers</legend>
      <div className="flex items-center gap-3">
        <Switch id="manualTrigger" checked={isManualActive} onCheckedChange={onManualChange} disabled={disabled} />
        <Label htmlFor="manualTrigger">Allow Run from the web</Label>
      </div>
      {crons.map((cron, index) => {
        const id = `triggers-${cron.key}`;
        const error = errors[`triggers.${index}.cronExpression`];
        return (
          <div key={cron.key} className="flex flex-col gap-2 rounded-md border p-3">
            <div className="flex flex-wrap items-center gap-3">
              <Label htmlFor={`${id}-cron`} className="sr-only">
                Schedule {index + 1}
              </Label>
              <Input
                id={`${id}-cron`}
                value={cron.cronExpression}
                onChange={(event) => patch(cron.key, { cronExpression: event.target.value })}
                className="w-56 font-mono"
                aria-invalid={Boolean(error)}
                aria-describedby={`${id}-error`}
              />
              <span className="text-xs text-muted-foreground">{describeCron(cron.cronExpression)}</span>
              <div className="ml-auto flex items-center gap-2">
                <Switch id={`${id}-active`} checked={cron.isActive} onCheckedChange={(isActive) => patch(cron.key, { isActive })} disabled={disabled} />
                <Label htmlFor={`${id}-active`}>Active</Label>
                <Button
                  type="button"
                  variant="ghost"
                  intent="danger"
                  size="icon-sm"
                  onClick={() => onCronsChange((current) => current.filter(({ key }) => key !== cron.key))}
                  aria-label={`Remove schedule ${index + 1}`}
                >
                  <Trash2 />
                </Button>
              </div>
            </div>
            <FieldError id={`${id}-error`} message={error} />
          </div>
        );
      })}
      <p className="text-xs text-muted-foreground">Cron expressions in the API server time zone: minute, hour, day of month, month, day of week.</p>
      <FieldError id="triggers-error" message={errors.triggers} />
      <div>
        <Button type="button" variant="outlined" intent="neutral" size="sm" onClick={onAddCron} disabled={disabled || crons.length >= MAX_JOB_TRIGGERS - 1}>
          <Plus />
          Add schedule
        </Button>
      </div>
    </fieldset>
  );
}
