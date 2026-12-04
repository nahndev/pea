import { describe, expect, it } from 'vitest';
import { formatDuration, formatFileSize, formatRelativeTime } from './format';

describe('formatDuration', () => {
  it('uses milliseconds below one second', () => {
    expect(formatDuration(412.34)).toBe('412.3 ms');
  });

  it('switches to seconds from one second', () => {
    expect(formatDuration(1500)).toBe('1.5 s');
  });
});

describe('formatFileSize', () => {
  it('picks the largest fitting unit', () => {
    expect(formatFileSize(0)).toBe('0 B');
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(1536)).toBe('1.5 KB');
    expect(formatFileSize(50 * 1024 * 1024)).toBe('50 MB');
  });
});

describe('formatRelativeTime', () => {
  const now = new Date('2026-12-04T10:00:00Z');

  it('uses the largest fitting unit', () => {
    expect(formatRelativeTime('2026-12-04T08:28:00Z', now)).toBe('2 hours ago');
    expect(formatRelativeTime('2026-12-01T10:00:00Z', now)).toBe('3 days ago');
  });

  it('says now for the current time', () => {
    expect(formatRelativeTime('2026-12-04T10:00:00Z', now)).toBe('now');
  });
});
