import { BadGatewayException, GatewayTimeoutException } from '@nestjs/common';
import { ErrorCode, NetworkLocation } from '@tomato/constants';
import { BYTES_PER_MB } from './network.constants';
import { NetworkService } from './network.service';

const streamOf = (chunkBytes: number, chunks: number) =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      for (let i = 0; i < chunks; i++) controller.enqueue(new Uint8Array(chunkBytes));
      controller.close();
    },
  });

describe('NetworkService', () => {
  let fetchMock: jest.SpyInstance;
  const service = new NetworkService();

  beforeEach(() => {
    fetchMock = jest.spyOn(global, 'fetch');
    jest.spyOn(service['logger'], 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  it('downloads up to the asked size and measures the speed', async () => {
    fetchMock.mockResolvedValue(new Response(streamOf(BYTES_PER_MB, 15), { status: 206 }));

    const result = await service.runSpeedTest({ location: NetworkLocation.HETZNER_NUREMBERG, sizeMb: 10 });

    expect(result).toMatchObject({ location: NetworkLocation.HETZNER_NUREMBERG, url: 'https://nbg1-speed.hetzner.com/100MB.bin', bytes: 10 * BYTES_PER_MB });
    expect(result.bytesPerSecond).toBeGreaterThan(0);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>).Range).toBe(`bytes=0-${10 * BYTES_PER_MB - 1}`);
  });

  it('counts a file smaller than the asked size', async () => {
    fetchMock.mockResolvedValue(new Response(streamOf(1024, 3), { status: 200 }));

    await expect(service.runSpeedTest({ location: NetworkLocation.OVH_FRANCE, sizeMb: 10 })).resolves.toMatchObject({ bytes: 3072 });
  });

  it('maps an error status', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 503 }));

    const result = service.runSpeedTest({ location: NetworkLocation.OVH_FRANCE, sizeMb: 10 });

    await expect(result).rejects.toBeInstanceOf(BadGatewayException);
    await expect(result).rejects.toMatchObject({ response: { code: ErrorCode.NETWORK_UNREACHABLE } });
  });

  it('maps a network failure', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));

    await expect(service.runSpeedTest({ location: NetworkLocation.OVH_FRANCE, sizeMb: 10 })).rejects.toMatchObject({
      response: { code: ErrorCode.NETWORK_UNREACHABLE },
    });
  });

  it('maps a timeout', async () => {
    jest.spyOn(AbortSignal, 'timeout').mockReturnValue(AbortSignal.abort(new DOMException('timeout', 'TimeoutError')));
    fetchMock.mockRejectedValue(new DOMException('timeout', 'TimeoutError'));

    const result = service.runSpeedTest({ location: NetworkLocation.OVH_FRANCE, sizeMb: 10 });

    await expect(result).rejects.toBeInstanceOf(GatewayTimeoutException);
    await expect(result).rejects.toMatchObject({ response: { code: ErrorCode.NETWORK_TIMEOUT } });
  });
});
