import { BadGatewayException, ConflictException, GatewayTimeoutException, HttpException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ErrorCode, NetworkLocation, SpeedTestEventType } from '@tomato/constants';
import type { CurrentUser, Paginated, SpeedTestEvent, SpeedTestResultView, SpeedTestRunView } from '@tomato/types';
import { concat, from, map, type Observable } from 'rxjs';
import type { SpeedTestResult } from '../../generated/client';
import type { CreateSpeedTestRunDto } from './dto/create-speed-test-run.dto';
import { BYTES_PER_MB, CF_RAY_HEADER, SPEED_TEST_PROGRESS_INTERVAL_MS, SPEED_TEST_TIMEOUT_MS, SPEED_TEST_URLS } from './network.constants';
import { NetworkRepository } from './network.repository';
import type { SpeedTestMeasure, SpeedTestProgress, SpeedTestRunWithResults } from './network.types';
import { recentBytesPerSecond, type SpeedTestSample, steadyBytesPerSecond } from './speed-test.measure';
import { SpeedTestRunner } from './speed-test.runner';

const toNumber = (value: bigint | null) => (value === null ? null : Number(value));

const toResultView = (result: SpeedTestResult): SpeedTestResultView => ({
  location: result.location as NetworkLocation,
  url: result.url,
  server: result.server,
  bytes: toNumber(result.bytes),
  latencyMs: result.latencyMs,
  durationMs: result.durationMs,
  bytesPerSecond: toNumber(result.bytesPerSecond),
  steadyBytesPerSecond: toNumber(result.steadyBytesPerSecond),
  errorCode: result.errorCode as ErrorCode | null,
  testedAt: result.createdAt.toISOString(),
});

const FAILED: Omit<SpeedTestMeasure, 'errorCode'> = { server: null, bytes: null, latencyMs: null, durationMs: null, bytesPerSecond: null, steadyBytesPerSecond: null };

@Injectable()
export class NetworkService {
  private readonly logger = new Logger(NetworkService.name);

  constructor(
    private readonly networkRepository: NetworkRepository,
    private readonly speedTestRunner: SpeedTestRunner,
  ) {}

  async findRunPage(limit: number, offset: number): Promise<Paginated<SpeedTestRunView>> {
    const { items, total } = await this.networkRepository.findRunPage(limit, offset);
    return { items: items.map((run) => this.toRunView(run)), total };
  }

  /** Returns at once; the locations asked (all by default) are tested in the background, followed with `events` */
  async createRun(user: CurrentUser, { sizeMb, locations: asked }: CreateSpeedTestRunDto): Promise<SpeedTestRunView> {
    const locations = Object.values(NetworkLocation).filter((location) => !asked || asked.includes(location));
    if (!this.speedTestRunner.reserve()) throw new ConflictException({ code: ErrorCode.SPEED_TEST_RUN_IN_PROGRESS });
    try {
      const run = await this.networkRepository.createRun({ sizeMb, userId: user.id });
      this.speedTestRunner.begin(run.id, locations);
      void this.execute(run.id, sizeMb, locations);
      return this.toRunView(run);
    } catch (error) {
      this.speedTestRunner.release();
      throw error;
    }
  }

  /** Live events of a running run; a finished one gives its results and `done` */
  async events(runId: string): Promise<Observable<{ data: SpeedTestEvent }>> {
    const watched = this.speedTestRunner.watch(runId);
    if (watched) return wrap(concat(from(watched.snapshot), watched.events));

    const run = await this.networkRepository.findRunWithResults(runId);
    if (!run) throw new NotFoundException({ code: ErrorCode.SPEED_TEST_RUN_NOT_FOUND });
    const events: SpeedTestEvent[] = [...run.results.map((result) => ({ type: SpeedTestEventType.RESULT, result: toResultView(result) })), { type: SpeedTestEventType.DONE }];
    return wrap(from(events));
  }

  /** One location after another; each result is saved, a failure too */
  private async execute(runId: string, sizeMb: number, locations: NetworkLocation[]) {
    const limit = sizeMb * BYTES_PER_MB;
    try {
      for (const location of locations) {
        this.speedTestRunner.emit(runId, { type: SpeedTestEventType.START, location });
        const url = SPEED_TEST_URLS[location](limit);
        const measure = await this.measure(url, limit, (progress) => this.speedTestRunner.emit(runId, { type: SpeedTestEventType.PROGRESS, location, ...progress })).catch(
          (error: HttpException): SpeedTestMeasure => ({ ...FAILED, errorCode: (error.getResponse() as { code: string }).code }),
        );
        const result = toResultView(await this.networkRepository.saveResult(runId, location, url, measure));
        this.speedTestRunner.emit(runId, { type: SpeedTestEventType.RESULT, result });
      }
    } catch (error) {
      this.logger.error(`Speed test run ${runId} stopped: ${String(error)}`);
    } finally {
      this.speedTestRunner.end(runId);
    }
  }

  /** Downloads `limit` bytes at most, reporting the progress a few times a second */
  private async measure(url: string, limit: number, onProgress: (progress: SpeedTestProgress) => void): Promise<SpeedTestMeasure> {
    const signal = AbortSignal.timeout(SPEED_TEST_TIMEOUT_MS);
    const startedAt = performance.now();
    let latencyMs: number;
    let server: string | null;
    let bytes = 0;
    const samples: SpeedTestSample[] = [];

    try {
      const response = await fetch(url, { headers: { Range: `bytes=0-${limit - 1}` }, signal });
      latencyMs = performance.now() - startedAt;
      if (!response.ok || !response.body) throw new BadGatewayException({ code: ErrorCode.NETWORK_UNREACHABLE });
      server = response.headers.get(CF_RAY_HEADER)?.split('-').at(-1) ?? null;
      const totalBytes = Math.min(limit, Number(response.headers.get('content-length')) || limit);

      const reader = response.body.getReader();
      let reportedAt = 0;
      while (bytes < limit) {
        const { done, value } = await reader.read();
        if (done) break;
        const now = performance.now();
        if (samples.length === 0) samples.push([now, 0]);
        bytes += value.byteLength;
        samples.push([now, bytes]);
        const elapsedMs = now - startedAt;
        if (elapsedMs - reportedAt >= SPEED_TEST_PROGRESS_INTERVAL_MS) {
          reportedAt = elapsedMs;
          onProgress({ bytes, totalBytes, elapsedMs: Math.round(elapsedMs), bytesPerSecond: recentBytesPerSecond(samples, now) });
        }
      }
      await reader.cancel();
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.warn(`Speed test ${url} failed: ${String(error)}`);
      if (signal.aborted) throw new GatewayTimeoutException({ code: ErrorCode.NETWORK_TIMEOUT });
      throw new BadGatewayException({ code: ErrorCode.NETWORK_UNREACHABLE });
    }

    const endedAt = performance.now();
    const durationMs = endedAt - startedAt;
    return {
      server,
      bytes,
      latencyMs: Math.round(latencyMs),
      durationMs: Math.round(durationMs),
      bytesPerSecond: durationMs > 0 ? Math.round((bytes * 1000) / durationMs) : 0,
      steadyBytesPerSecond: steadyBytesPerSecond(samples, endedAt),
      errorCode: null,
    };
  }

  private toRunView({ id, sizeMb, user, createdAt, results }: SpeedTestRunWithResults): SpeedTestRunView {
    const views = results.map(toResultView);
    const running = this.speedTestRunner.locationsOf(id);
    const locations = running ?? Object.values(NetworkLocation).filter((location) => views.some((result) => result.location === location));
    return { id, sizeMb, user, createdAt: createdAt.toISOString(), isRunning: running !== null, locations, results: views };
  }
}

/** Nest sends each `data` as one SSE message */
const wrap = (events: Observable<SpeedTestEvent>): Observable<{ data: SpeedTestEvent }> => events.pipe(map((data) => ({ data })));
