export interface PageLoadFixture {
  durationMs: number;
  route?: string;
  previousRoute?: string;
  status?: string;
  visibleMs?: number;
  requestCount?: number;
  longFrameMs?: number;
  identities?: unknown;
}

export const pageLoadLine = ({
  durationMs,
  route = '/synthese/:id?',
  previousRoute,
  status = 'settled',
  visibleMs = durationMs / 2,
  requestCount = 10,
  longFrameMs = 0,
  identities,
}: PageLoadFixture): string =>
  JSON.stringify({
    '@timestamp': '2026-11-16T03:09:36.343Z',
    name: 'page-load',
    source: 'route',
    route,
    previousRoute,
    status,
    duration: durationMs,
    visibleDuration: visibleMs,
    requestCount,
    longFrameDuration: longFrameMs,
    identities,
  });

/** Page subject of a fixture load */
export const pageOf = (route: string): string => `[page-load][route] ${route}`;
