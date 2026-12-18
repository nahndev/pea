import { BadGatewayException, GatewayTimeoutException, HttpException, Injectable, Logger } from '@nestjs/common';
import { ErrorCode } from '@tomato/constants';
import type { SpeedTestResult } from '@tomato/types';
import type { RunSpeedTestDto } from './dto/run-speed-test.dto';
import { BYTES_PER_MB, SPEED_TEST_TIMEOUT_MS, SPEED_TEST_URLS } from './network.constants';

@Injectable()
export class NetworkService {
  private readonly logger = new Logger(NetworkService.name);

  async runSpeedTest({ location, sizeMb }: RunSpeedTestDto): Promise<SpeedTestResult> {
    const url = SPEED_TEST_URLS[location];
    const limit = sizeMb * BYTES_PER_MB;
    const signal = AbortSignal.timeout(SPEED_TEST_TIMEOUT_MS);
    const startedAt = performance.now();
    let latencyMs: number;
    let bytes = 0;

    try {
      const response = await fetch(url, { headers: { Range: `bytes=0-${limit - 1}` }, signal });
      latencyMs = performance.now() - startedAt;
      if (!response.ok || !response.body) throw new BadGatewayException({ code: ErrorCode.NETWORK_UNREACHABLE });

      const reader = response.body.getReader();
      while (bytes < limit) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
      }
      await reader.cancel();
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.warn(`Speed test ${url} failed: ${String(error)}`);
      if (signal.aborted) throw new GatewayTimeoutException({ code: ErrorCode.NETWORK_TIMEOUT });
      throw new BadGatewayException({ code: ErrorCode.NETWORK_UNREACHABLE });
    }

    const durationMs = performance.now() - startedAt;
    return {
      location,
      url,
      bytes,
      latencyMs: Math.round(latencyMs),
      durationMs: Math.round(durationMs),
      bytesPerSecond: durationMs > 0 ? Math.round((bytes * 1000) / durationMs) : 0,
      testedAt: new Date().toISOString(),
    };
  }
}
