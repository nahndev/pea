import type { IssueView } from '@tomato/types';
import { describe, expect, it } from 'vitest';
import { EMPTY_SELECTION, parseIssueSelection, refreshIssueSelection, serializeIssueSelection } from './issue-selection';

const issue = (id: string, issueCount = 1) => ({ id, issueCount }) as IssueView;

describe('parseIssueSelection', () => {
  it('reads back a serialized selection', () => {
    const selection = new Map([['a', issue('a')]]);

    expect(parseIssueSelection(serializeIssueSelection(selection))).toEqual(selection);
  });

  it.each([null, '', 'not json', '{"id":"a"}', '[1, {"name":"x"}]'])('reads %j as empty', (raw) => {
    expect(parseIssueSelection(raw).size).toBe(0);
  });
});

describe('refreshIssueSelection', () => {
  it('replaces selected issues with their fresh copies only', () => {
    const selection = new Map([['a', issue('a', 1)]]);

    const next = refreshIssueSelection(selection, [issue('a', 5), issue('b', 2)]);

    expect([...next.values()]).toEqual([issue('a', 5)]);
  });

  it('keeps the same selection when nothing changed', () => {
    const selection = new Map([['a', issue('a')]]);

    expect(refreshIssueSelection(selection, [issue('a'), issue('b')])).toBe(selection);
    expect(refreshIssueSelection(EMPTY_SELECTION, [issue('a')])).toBe(EMPTY_SELECTION);
  });
});
