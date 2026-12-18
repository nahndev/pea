import type { NetworkLocation, SpeedTestSizeMb } from '@tomato/constants';
import type { SpeedTestResult } from '@tomato/types';
import { apiClient } from '@/shared/lib/api-client';

export const networkService = {
  async runSpeedTest(input: { location: NetworkLocation; sizeMb: SpeedTestSizeMb }, signal?: AbortSignal) {
    const { data } = await apiClient.post<SpeedTestResult>('/network/speed-tests', input, { signal });
    return data;
  },
};
