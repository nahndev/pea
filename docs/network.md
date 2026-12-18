# Network

Menu **System → Network** (`/network`, permission `manager:network`) measures the download speed of the system
(from the API server) to servers in other locations, live, and keeps every measure as history.

## Speed test

Nothing runs when the page opens. **Run test** starts a run with the chosen **download size** (10, 25, 50 or
100 MB, default 100, like `curl` on the whole file). The API answers at once and tests the locations in the
background, one after another so they do not share the bandwidth; each result is saved as soon as it comes. Only one
run goes on at a time (`409 SPEED_TEST_RUN_IN_PROGRESS`).

The page follows the run over SSE: the card being tested shows the current speed, the bytes downloaded and a progress
bar, a few times a second. Opening the page during a run (started elsewhere too) follows it the same way. Otherwise
the cards show the latest saved run. A smaller size reads lower: the connection setup (~1 s) and ramp-up weigh more
in a short download.

| Location (`NetworkLocation`) | File                                                                    |
| ---------------------------- | ----------------------------------------------------------------------- |
| `hetzner-nuremberg`          | `https://nbg1-speed.hetzner.com/100MB.bin`                              |
| `ovh-france`                 | `https://proof.ovh.net/files/100Mb.dat`                                 |
| `cloudflare`                 | `https://speed.cloudflare.com/__down?bytes=<size>`, as speed.cloudflare.com |

Hetzner and OVH serve 100 MB files; the API asks `Range: bytes=0-<size - 1>` and stops reading at the size.
Cloudflare generates the size asked, up to 99,999,999 bytes (it refuses 100,000,000 or more), so the 100 MB size reads
95.4 MB there. Cloudflare answers from the nearest data center: its code (`HKG`, from `CF-RAY`) is saved as `server`
and shown on the card.

Two speeds are saved, in bytes per second and shown in Mbps:

- **Steady** (`steadyBytesPerSecond`, the main number): the transfer without its first 2 s (at most its first half),
  so the connection ramp-up does not pull it down. It hardly depends on the size: on Hetzner 25 / 50 / 100 MB gave
  96 / 89 / 106 Mbps where the average gave 48 / 64 / 84. Runs saved before it show the average.
- **Average** (`bytesPerSecond`): the bytes over the whole download, connection included, like
  `curl -o /dev/null -w "%{speed_download}"`; shown under the steady speed to compare with a terminal.

The live speed of the card being tested is the speed over the last second.

## History

**History** lists the runs, latest first, 20 per page (`?page=`): time, who ran it, size and the speed of each
location (`Failed` with the error on hover, the data center on hover for Cloudflare).

| Table                | Content                                                                                       |
| -------------------- | --------------------------------------------------------------------------------------------- |
| `speed_test_runs`    | `size_mb`, `user_id` (who ran it; `NULL` once the user is deleted), `created_at`              |
| `speed_test_results` | `run_id` (cascade), `location` (unique per run), `url`, `server`, `bytes`, `latency_ms`, `duration_ms`, `bytes_per_second`, `steady_bytes_per_second`, `error_code` |

A failed download is saved too, with its `error_code` and no measures. Runs live in the API memory while they go on:
a run cut by an API restart stays with the results saved so far.

## API

| Route                                          | Does                                                                   |
| ---------------------------------------------- | ---------------------------------------------------------------------- |
| `GET /rest/network/speed-test-runs?limit&offset` | `Paginated<SpeedTestRunView>`, latest first, with their results and `isRunning` |
| `POST /rest/network/speed-test-runs`           | `{ sizeMb }` → the run, started in the background                      |
| `GET /rest/network/speed-test-runs/:id/events` | SSE of `SpeedTestEvent` (JSON `data`), ending with `done`               |

Events: `start` (a location begins), `progress` (`bytes`, `totalBytes`, `elapsedMs`, `bytesPerSecond` over the last second, every 250 ms),
`result` (the saved `SpeedTestResultView`), `done`. A late subscriber first gets the `start` / `result` events so far;
a finished run gives its results and `done`. All routes need `manager:network`. A failed download is not an HTTP
error: the result has `errorCode` `NETWORK_UNREACHABLE` (connection failed or an error status) or `NETWORK_TIMEOUT`
(over 120 s).
