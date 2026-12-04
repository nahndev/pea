import type { IssueView } from '@tomato/types';
import { describe, expect, it } from 'vitest';
import { groupIssuesBySubject } from './issue-groups';

const issue = (id: string, subjectId: string) => ({ id, subject: { uuid: subjectId } }) as IssueView;

describe('groupIssuesBySubject', () => {
  it('groups consecutive issues of one subject', () => {
    const groups = groupIssuesBySubject([issue('1', 'a'), issue('2', 'a'), issue('3', 'b')]);
    expect(groups.map((group) => [group.subjectId, group.issues.map(({ id }) => id)])).toEqual([
      ['a', ['1', '2']],
      ['b', ['3']],
    ]);
  });

  it('keeps the order when a subject comes back later', () => {
    const groups = groupIssuesBySubject([issue('1', 'a'), issue('2', 'b'), issue('3', 'a')]);
    expect(groups.map(({ subjectId }) => subjectId)).toEqual(['a', 'b', 'a']);
  });

  it('returns no group without issues', () => {
    expect(groupIssuesBySubject([])).toEqual([]);
  });
});
