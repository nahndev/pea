import { formatDuration } from '@/shared/lib/format';

/** Duration between two ISO dates, `null` while running */
export const formatRunDuration = (startedAt: string, finishedAt: string | null) =>
  finishedAt ? formatDuration(new Date(finishedAt).getTime() - new Date(startedAt).getTime()) : null;
