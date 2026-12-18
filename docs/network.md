# Network

Menu **System → Network** (`/network`, permission `manager:network`) measures the download speed of the system
(from the API server) to servers in other locations, one card per location.

## Speed test

Opening the page tests each location in turn, so the tests do not share the bandwidth. **Run again** tests again;
changing the **download size** (10, 25, 50 or 100 MB, default 10) starts a new run.

| Location (`NetworkLocation`) | File                                          |
| ---------------------------- | --------------------------------------------- |
| `hetzner-nuremberg`          | `https://nbg1-speed.hetzner.com/100MB.bin`    |
| `ovh-france`                 | `https://proof.ovh.net/files/100Mb.dat`       |

The API downloads the file with `Range: bytes=0-<size - 1>` and stops reading at the size, so a server that ignores
the range still reads only the asked size. Like `curl -o /dev/null -w "%{speed_download}"`, the speed is the bytes
over the whole download, shown in Mbps.

| Field            | Meaning                                         |
| ---------------- | ----------------------------------------------- |
| `bytes`          | Bytes read, at most the size                    |
| `latencyMs`      | Until the response headers                      |
| `durationMs`     | Until the last byte                             |
| `bytesPerSecond` | `bytes` / `durationMs`                          |

## API

| Route                            | Permission        | Does                                                         |
| -------------------------------- | ----------------- | ------------------------------------------------------------ |
| `POST /rest/network/speed-tests` | `manager:network` | `{ location, sizeMb }` → `SpeedTestResult` of that location |

Errors: `502 NETWORK_UNREACHABLE` (connection failed or an error status), `504 NETWORK_TIMEOUT` (over 120 s).
