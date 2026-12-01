import { describe, expect, it } from 'vitest';
import { MAX_LOG_FILE_SIZE } from '@/shared/lib/log-file.constants';
import { createAnalysisSchema } from './analyses.schemas';

const file = (content = '{"method":"GET","route":"/api/cart","ms":120}\n', name = 'a.jsonl') => new File([content], name);
const messages = (input: unknown) => {
  const result = createAnalysisSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map(({ path, message }) => `${path.join('.')}:${message}`);
};
const base = { repo: 'a', title: 'Release 1' };

describe('createAnalysisSchema', () => {
  it('accepts a repo with a file and trims the repo and the title', () => {
    const parsed = createAnalysisSchema.parse({ repo: '  feat/x ', title: ' Release 1 ', schema: 'API', api_metric: file() });

    expect(parsed.repo).toBe('feat/x');
    expect(parsed.title).toBe('Release 1');
  });

  it('requires a repo and a title', () => {
    const errors = messages({ repo: '   ', title: '', schema: 'API', api_metric: file() });
    expect(errors).toContain('repo:required');
    expect(errors).toContain('title:required');
    expect(messages({ repo: 'a', schema: 'API', api_metric: file() })).toContain('title:required');
  });

  it('requires a known schema', () => {
    expect(messages({ ...base, api_metric: file() })).toContain('schema:required');
    expect(messages({ ...base, schema: 'NOPE', api_metric: file() })).toContain('schema:required');
    expect(createAnalysisSchema.parse({ ...base, schema: 'QUERY', api_metric: file() }).schema).toBe('QUERY');
  });

  it('requires a file', () => {
    expect(messages({ ...base, schema: 'API' })).toContain('api_metric:file_required');
  });

  it('rejects empty and oversized files', () => {
    expect(messages({ ...base, schema: 'API', api_metric: file('') })).toContain('api_metric:empty');
    const big = file();
    Object.defineProperty(big, 'size', { value: MAX_LOG_FILE_SIZE + 1 });
    expect(messages({ ...base, schema: 'API', api_metric: big })).toContain('api_metric:too_large');
  });

  it('accepts an add-on id and rejects an empty one', () => {
    expect(createAnalysisSchema.parse({ ...base, schema: 'API', api_metric: file(), addOn: 'leaneo' })).toMatchObject({ addOn: 'leaneo' });
    expect(createAnalysisSchema.parse({ ...base, schema: 'BUG', bug_log: file(), addOn: 'leaneo' })).toMatchObject({ addOn: 'leaneo' });
    expect(messages({ ...base, schema: 'API', api_metric: file(), addOn: '' })).toContain('addOn:invalid');
  });

  describe('bug', () => {
    it('accepts a bug log', () => {
      expect(createAnalysisSchema.parse({ ...base, schema: 'BUG', bug_log: file() })).toMatchObject({ schema: 'BUG' });
    });

    it('requires the bug log, not the API metric log', () => {
      expect(messages({ ...base, schema: 'BUG', api_metric: file() })).toContain('bug_log:file_required');
      expect(messages({ ...base, schema: 'BUG', bug_log: file('') })).toContain('bug_log:empty');
    });
  });

  describe('frontend', () => {
    it('accepts a frontend metric log', () => {
      expect(createAnalysisSchema.parse({ ...base, schema: 'FRONTEND', frontend_metric: file(), addOn: 'leaneo' })).toMatchObject({ schema: 'FRONTEND', addOn: 'leaneo' });
    });

    it('requires the frontend metric log, not the API metric log', () => {
      expect(messages({ ...base, schema: 'FRONTEND', api_metric: file() })).toContain('frontend_metric:file_required');
    });
  });

  describe('n+1 query', () => {
    it('accepts an N+1 query log', () => {
      expect(createAnalysisSchema.parse({ ...base, schema: 'N_PLUS_ONE', n_plus_one_log: file(), addOn: 'leaneo' })).toMatchObject({ schema: 'N_PLUS_ONE', addOn: 'leaneo' });
    });

    it('requires the N+1 query log, not the API metric log', () => {
      expect(messages({ ...base, schema: 'N_PLUS_ONE', api_metric: file() })).toContain('n_plus_one_log:file_required');
    });
  });

  it('rejects an unknown schema', () => {
    expect(createAnalysisSchema.safeParse({ ...base, schema: 'DATABASE', databaseId: 'db-1' }).success).toBe(false);
  });
});
