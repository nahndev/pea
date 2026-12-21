import { ErrorCode, NetworkLocation, SpeedTestEventType } from '@tomato/constants';
import type { CurrentUser, SpeedTestEvent } from '@tomato/types';
import { lastValueFrom, toArray } from 'rxjs';
import type { SpeedTestResult } from '../../generated/client';
import { BYTES_PER_MB } from './network.constants';
import { NetworkRepository } from './network.repository';
import { NetworkService } from './network.service';
import type { SpeedTestMeasure } from './network.types';
import { SpeedTestRunner } from './speed-test.runner';

const streamOf = (chunkBytes: number, chunks: number) =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      for (let i = 0; i < chunks; i++) controller.enqueue(new Uint8Array(chunkBytes));
      controller.close();
    },
  });

describe('NetworkService', () => {
  const at = new Date('2026-12-18T09:00:00.000Z');
  const user = { id: 'u-1', name: 'Ann', username: 'ann', group: { id: 'g-1', name: 'Admins' }, permissions: [] } as CurrentUser;
  const run = { id: 'r-1', sizeMb: 10, userId: 'u-1', createdAt: at, user: { id: 'u-1', name: 'Ann', username: 'ann' }, results: [] as SpeedTestResult[] };
  const codeOf = async (promise: Promise<unknown>) => ((await promise.catch((e: Error) => e)) as { getResponse: () => { code: string } }).getResponse().code;

  let fetchMock: jest.SpyInstance;
  let networkRepository: jest.Mocked<Pick<NetworkRepository, 'createRun' | 'findRunWithResults' | 'findRunPage' | 'saveResult'>>;
  let networkService: NetworkService;

  /** Events until `done` */
  const eventsOf = async (runId: string) => lastValueFrom((await networkService.events(runId)).pipe(toArray()));
  const dataOf = (events: { data: SpeedTestEvent }[]) => events.map(({ data }) => data);

  beforeEach(() => {
    fetchMock = jest.spyOn(global, 'fetch').mockImplementation(async () => new Response(streamOf(BYTES_PER_MB, 15), { status: 206 }));
    networkRepository = {
      createRun: jest.fn().mockResolvedValue(run),
      findRunWithResults: jest.fn().mockResolvedValue(null),
      findRunPage: jest.fn(),
      saveResult: jest.fn().mockImplementation(
        async (runId: string, location: string, url: string, measure: SpeedTestMeasure): Promise<SpeedTestResult> => ({
          id: `s-${location}`,
          runId,
          location,
          url,
          ...measure,
          bytes: measure.bytes === null ? null : BigInt(measure.bytes),
          bytesPerSecond: measure.bytesPerSecond === null ? null : BigInt(measure.bytesPerSecond),
          steadyBytesPerSecond: measure.steadyBytesPerSecond === null ? null : BigInt(measure.steadyBytesPerSecond),
          createdAt: at,
        }),
      ),
    };
    networkService = new NetworkService(networkRepository as unknown as NetworkRepository, new SpeedTestRunner());
    jest.spyOn(networkService['logger'], 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  it('returns the run at once and tests the locations one after another', async () => {
    const created = await networkService.createRun(user, { sizeMb: 10 });
    expect(created).toMatchObject({ id: 'r-1', sizeMb: 10, isRunning: true, results: [] });

    const events = dataOf(await eventsOf('r-1'));

    expect(events.filter(({ type }) => type !== SpeedTestEventType.PROGRESS).map((event) => (event.type === SpeedTestEventType.RESULT ? event.result.location : event.type))).toEqual([
      SpeedTestEventType.START,
      NetworkLocation.OVH_FRANCE,
      SpeedTestEventType.START,
      NetworkLocation.CLOUDFLARE,
      SpeedTestEventType.DONE,
    ]);
    expect(networkRepository.saveResult).toHaveBeenCalledTimes(2);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>).Range).toBe(`bytes=0-${10 * BYTES_PER_MB - 1}`);
  });

  it('tests only the locations asked', async () => {
    const created = await networkService.createRun(user, { sizeMb: 10, locations: [NetworkLocation.CLOUDFLARE] });
    expect(created.locations).toEqual([NetworkLocation.CLOUDFLARE]);

    const events = dataOf(await eventsOf('r-1'));

    expect(events.filter(({ type }) => type === SpeedTestEventType.START)).toEqual([{ type: SpeedTestEventType.START, location: NetworkLocation.CLOUDFLARE }]);
    expect(networkRepository.saveResult).toHaveBeenCalledTimes(1);
  });

  it('asks Cloudflare for the size, at most its limit, and keeps the data center', async () => {
    networkRepository.createRun.mockResolvedValue({ ...run, sizeMb: 100 });
    fetchMock.mockImplementation(async () => new Response(streamOf(1024, 2), { status: 200, headers: { 'CF-RAY': 'a6badae32bdb75cb-HKG' } }));

    await networkService.createRun(user, { sizeMb: 100 });
    const results = dataOf(await eventsOf('r-1')).flatMap((event) => (event.type === SpeedTestEventType.RESULT ? [event.result] : []));

    expect(results.find(({ location }) => location === NetworkLocation.CLOUDFLARE)).toMatchObject({
      url: 'https://speed.cloudflare.com/__down?bytes=99999999',
      server: 'HKG',
      bytes: 2048,
    });
  });

  it('saves a failed download with its error code and goes on', async () => {
    fetchMock.mockImplementationOnce(async () => {
      throw new TypeError('fetch failed');
    });

    await networkService.createRun(user, { sizeMb: 10 });
    const results = dataOf(await eventsOf('r-1')).flatMap((event) => (event.type === SpeedTestEventType.RESULT ? [event.result] : []));

    expect(results.map(({ errorCode }) => errorCode)).toEqual([ErrorCode.NETWORK_UNREACHABLE, null]);
    expect(results[0]).toMatchObject({ bytes: null, bytesPerSecond: null, steadyBytesPerSecond: null });
    expect(results[1].steadyBytesPerSecond).toBeGreaterThan(0);
  });

  it('runs one test at a time', async () => {
    await networkService.createRun(user, { sizeMb: 10 });

    expect(await codeOf(networkService.createRun(user, { sizeMb: 10 }))).toBe(ErrorCode.SPEED_TEST_RUN_IN_PROGRESS);
    await eventsOf('r-1');
    await expect(networkService.createRun(user, { sizeMb: 10 })).resolves.toMatchObject({ id: 'r-1' });
    await eventsOf('r-1');
  });

  it('gives the saved results of a finished run', async () => {
    networkRepository.findRunWithResults.mockResolvedValue({
      ...run,
      results: [{ id: 's-1', runId: 'r-1', location: NetworkLocation.OVH_FRANCE, url: 'u', server: null, bytes: 10n, latencyMs: 1, durationMs: 2, bytesPerSecond: 5n, steadyBytesPerSecond: 6n, errorCode: null, createdAt: at }],
    });

    expect(dataOf(await eventsOf('r-1'))).toEqual([expect.objectContaining({ type: SpeedTestEventType.RESULT, result: expect.objectContaining({ bytes: 10, bytesPerSecond: 5, steadyBytesPerSecond: 6 }) }), { type: SpeedTestEventType.DONE }]);
  });

  it('rejects an unknown run', async () => {
    expect(await codeOf(networkService.events('r-2'))).toBe(ErrorCode.SPEED_TEST_RUN_NOT_FOUND);
  });
});
