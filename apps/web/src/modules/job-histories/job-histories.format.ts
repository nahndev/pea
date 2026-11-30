import { formatDuration } from '@/shared/lib/format';

/** Duration between two ISO dates, `null` while running */
export const formatRunDuration = (startedAt: string, finishedAt: string | null) =>
  finishedAt ? formatDuration(new Date(finishedAt).getTime() - new Date(startedAt).getTime()) : null;

/** Local days `from` / `to` (inclusive) → ISO bounds, `to` exclusive */
export function toStartedRange(from: string | undefined, to: string | undefined) {
  const startOf = (day: string, offset = 0) => {
    const [year, month, date] = day.split('-').map(Number) as [number, number, number];
    return new Date(year, month - 1, date + offset).toISOString();
  };
  return { from: from && startOf(from), to: to && startOf(to, 1) };
}
