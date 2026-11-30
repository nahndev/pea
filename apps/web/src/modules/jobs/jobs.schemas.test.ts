import { AnalysisSchema, JobTaskType } from '@tomato/constants';
import { describe, expect, it } from 'vitest';
import { jobSchema } from './jobs.schemas';

const messages = (input: unknown) => {
  const result = jobSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map(({ path, message }) => `${path.join('.')}:${message}`);
};

const task = { type: JobTaskType.ANALYSIS, name: 'Slow API', logSourceId: 'source-1', repoId: 'repo-1', schema: AnalysisSchema.API, addOn: 'leaneo', title: '{date}' };
const valid = { name: 'Leaneo daily', cronExpression: '0 1 * * *', isActive: true, tasks: [task] };

describe('jobSchema', () => {
  it('accepts a daily job', () => {
    expect(messages(valid)).toEqual([]);
  });

  it('requires at least one task', () => {
    expect(messages({ ...valid, tasks: [] })).toEqual(['tasks:tasks_required']);
  });

  it('rejects a cron with a missing field', () => {
    expect(messages({ ...valid, cronExpression: '0 1 * *' })).toEqual(['cronExpression:invalid_cron']);
  });

  it('requires a task name', () => {
    expect(messages({ ...valid, tasks: [{ ...task, name: ' ' }] })).toEqual(['tasks.0.name:required']);
  });

  it('rejects database analyses and points to the task field', () => {
    expect(messages({ ...valid, tasks: [{ ...task, schema: AnalysisSchema.DATABASE, logSourceId: '', repoId: '' }] })).toEqual([
      'tasks.0.logSourceId:required',
      'tasks.0.repoId:required',
      'tasks.0.schema:invalid',
    ]);
  });
});
