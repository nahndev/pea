/** 5 or 6 fields; the API checks the values */
export const CRON_EXPRESSION_PATTERN = /^\S+(\s+\S+){4,5}$/;

export const DEFAULT_CRON_EXPRESSION = '0 1 * * *';

export const DEFAULT_TASK_TITLE = '{date}';

export const JOB_FIELD_ERRORS: Record<string, string> = {
  required: 'This field is required.',
  too_long: 'Must be at most 255 characters.',
  too_long_cron: 'Must be at most 100 characters.',
  invalid_cron: 'Use 5 or 6 fields, e.g. 0 1 * * * for every day at 01:00.',
  triggers_required: 'Add a schedule or allow Run.',
  too_many_triggers: 'Too many schedules.',
  duplicated_cron: 'Each schedule must be different.',
  offset_days: 'Use a whole number of days between -365 and 365.',
  offset_hours: 'Use a whole number of hours between -23 and 23.',
  tasks_required: 'Add at least one task.',
  too_many_tasks: 'Too many tasks.',
  invalid: 'This value is not valid.',
};
