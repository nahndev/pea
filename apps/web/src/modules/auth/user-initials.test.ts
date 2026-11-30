import { describe, expect, it } from 'vitest';
import { userInitials } from './user-initials';

describe('userInitials', () => {
  it('takes the first letters of the first two words', () => {
    expect(userInitials('Ada  Lovelace King')).toBe('AL');
  });

  it('takes two letters of a single word', () => {
    expect(userInitials('Administrator')).toBe('AD');
    expect(userInitials('x')).toBe('X');
  });
});
