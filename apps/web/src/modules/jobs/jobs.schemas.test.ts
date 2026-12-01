import { AnalysisSchema, JobTaskType } from '@tomato/constants';
import { describe, expect, it } from 'vitest';
import { jobSchema } from './jobs.schemas';

const messages = (input: unknown) => {
  const result = jobSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map(({ path, message }) => `${path.join('.')}:${message}`);
};

const task = { type: JobTaskType.ANALYSIS, name: 'Slow API', resourceId: 'source-1', repoId: 'repo-1', schema: AnalysisSchema.API, addOn: 'leaneo', title: '{date}' };
const cron = { cronExpression: '0 1 * * *', isActive: true };
const valid = { name: 'Leaneo daily', cronTriggers: [cron], offsetDay: -1, offsetTime: 0, tasks: [task] };

describe('jobSchema', () => {
  it('accepts a daily job', () => {
    expect(messages(valid)).toEqual([]);
  });

  it('requires at least one task', () => {
    expect(messages({ ...valid, tasks: [] })).toEqual(['tasks:tasks_required']);
  });

  it('rejects a cron with a missing field and points to its trigger', () => {
    expect(messages({ ...valid, cronTriggers: [cron, { ...cron, cronExpression: '0 1 * *' }] })).toEqual(['cronTriggers.1.cronExpression:invalid_cron']);
  });

  it('accepts a job without schedule, or several schedules', () => {
    expect(messages({ ...valid, cronTriggers: [] })).toEqual([]);
    expect(messages({ ...valid, cronTriggers: [cron, { ...cron, cronExpression: '0 13 * * *', isActive: false }] })).toEqual([]);
  });

  it('rejects the same schedule twice', () => {
    expect(messages({ ...valid, cronTriggers: [cron, cron] })).toEqual(['cronTriggers:duplicated_cron']);
  });

  it.each([
    [{ offsetDay: -366 }, 'offsetDay:offset_days'],
    [{ offsetDay: 1.5 }, 'offsetDay:offset_days'],
    [{ offsetTime: 24 }, 'offsetTime:offset_hours'],
    [{ offsetTime: Number.NaN }, 'offsetTime:offset_hours'],
  ])('rejects the offset %o', (offset, expected) => {
    expect(messages({ ...valid, ...offset })).toEqual([expected]);
  });

  it('requires a task name', () => {
    expect(messages({ ...valid, tasks: [{ ...task, name: ' ' }] })).toEqual(['tasks.0.name:required']);
  });

  it('rejects an unknown schema and points to the task field', () => {
    expect(messages({ ...valid, tasks: [{ ...task, schema: 'DATABASE', resourceId: '', repoId: '' }] })).toEqual([
      'tasks.0.resourceId:required',
      'tasks.0.repoId:required',
      'tasks.0.schema:invalid',
    ]);
  });
});
