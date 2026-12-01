import { describe, expect, it } from 'vitest';
import { isNavItemActive, navSectionOf } from './navigation';

describe('navigation', () => {
  it('finds the section of a page and its sub pages', () => {
    expect(navSectionOf('/jobs')).toBe('Automation');
    expect(navSectionOf('/resources/1')).toBe('Sources');
    expect(navSectionOf('/platforms/jira')).toBe('Integrations');
    expect(navSectionOf('/identities/1')).toBe('Analysis');
    expect(navSectionOf('/login')).toBeUndefined();
  });

  it('does not match a sibling with the same prefix', () => {
    expect(isNavItemActive('/repos', '/repos/acme')).toBe(true);
    expect(isNavItemActive('/user', '/users')).toBe(false);
  });

  it('matches only the page itself when exact', () => {
    expect(isNavItemActive('/repos', '/repos', true)).toBe(true);
    expect(isNavItemActive('/repos', '/repos/acme', true)).toBe(false);
  });
});
