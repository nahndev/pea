import { useEffect, useState } from 'react';

/** Longest delay `setTimeout` takes (about 24.8 days) */
const MAX_TIMEOUT_MS = 2 ** 31 - 1;

/** Current time, refreshed at the timestamp `nextTick` gives (never, for `null`) */
export function useNow(nextTick: (now: Date) => number | null) {
  const [now, setNow] = useState(() => new Date());
  const tick = nextTick(now);

  useEffect(() => {
    if (tick === null) return;
    // +1 ms so the refreshed `now` is strictly after the tick
    const timeout = setTimeout(() => setNow(new Date()), Math.min(MAX_TIMEOUT_MS, Math.max(0, tick - Date.now()) + 1));
    return () => clearTimeout(timeout);
  }, [tick]);

  return now;
}
