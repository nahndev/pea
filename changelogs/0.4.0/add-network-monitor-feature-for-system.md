# Add network monitor feature for system

## Currently

- The system has no view of network traffic: no schema, metric or rule covers individual requests, their timing, size or failures.
- Analysis schemas ([analysis-schema.constants.ts](../../packages/constants/src/analysis-schema.constants.ts)): `API`, `QUERY`, `BUG`, `FRONTEND`, `N_PLUS_ONE`.
- `FRONTEND` ([frontend_metric.md](../../docs/frontend_metric.md)) logs one line per page load, with only totals for its network activity:
  - `requestCount` is used by `CHATTY_PAGE`, which flags a P95 above `maxRequests` ([rules.md](../../docs/rules.md)).
  - `requestDuration` is accepted but not used yet.
  - Nothing says which requests a page sent, how long each took, how big it was, or whether it failed (HTTP status, network error, timeout).
- `API` ([api_metric.md](../../docs/api_metric.md)) measures endpoints on the server side only, so it misses network latency, failed connections and requests to third parties.
- A failure such as an unreachable host or a timeout is not tracked anywhere. Only the Jira client handles one, for itself (`502 PLATFORM_UNREACHABLE`, [platforms.md](../../docs/platforms.md)).
- Resources ([resource.constants.ts](../../packages/constants/src/resource.constants.ts)) only read logs from a `LOCAL_FILE`.
- Wanted: monitor the network traffic of the system (requests per page and endpoint, latency, payload size, failures), shown as metrics and issues like the other schemas.

## Acceptance Criteria

- [x] Add menu /network
- [x] When open, call api to detect network
      curl -o /dev/null -w "%{speed_download}\n" https://nbg1-speed.hetzner.com/100MB.bin
      curl -o /dev/null -w "%{speed_download}\n" https://proof.ovh.net/files/100Mb.dat
- [x] Update size of .bin
- [x] Display with card for location

## Solutions

- [x] Menu **System → Network** (`/network`), new permission `manager:network` (seed grants it to `Administrators`; re-run `pnpm seed` on an existing database). [network.md](../../docs/network.md)
- [x] `POST /rest/network/speed-tests` `{ location, sizeMb }` ([network.service.ts](../../apps/api/src/modules/network/network.service.ts)): downloads the location file with `Range: bytes=0-<size - 1>`, stops at the size, returns `bytes`, `latencyMs`, `durationMs`, `bytesPerSecond` like `curl -w "%{speed_download}"`. `502 NETWORK_UNREACHABLE`, `504 NETWORK_TIMEOUT` (120 s).
- [x] Size: a **download size** select (10 / 25 / 50 / 100 MB, default 10 MB) instead of always 100 MB; changing it runs again.
- [x] One card per location ([speed-test-card.tsx](../../apps/web/src/modules/network/components/speed-test-card.tsx)): city, country, provider, host, status, speed in Mbps, latency, downloaded size, duration. Locations run one at a time on open ([use-speed-tests.ts](../../apps/web/src/modules/network/hooks/use-speed-tests.ts)); **Run again** tests again.
