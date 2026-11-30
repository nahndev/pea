import { describe, expect, it } from 'vitest';
import { rowLinkAction } from './row-link';

describe('rowLinkAction', () => {
  const click = { button: 0, isModified: false, isOnControl: false, hasSelection: false };

  it('opens on a plain click', () => {
    expect(rowLinkAction(click)).toBe('open');
  });

  it.each([
    ['a modified click', { isModified: true }],
    ['a middle click', { button: 1 }],
  ])('opens a new tab on %s', (_, overrides) => {
    expect(rowLinkAction({ ...click, ...overrides })).toBe('open-new-tab');
  });

  it.each([
    ['a control of the row', { isOnControl: true }],
    ['the end of a text selection', { hasSelection: true }],
    ['a right click', { button: 2 }],
  ])('does nothing on %s', (_, overrides) => {
    expect(rowLinkAction({ ...click, ...overrides })).toBe('none');
  });
});
