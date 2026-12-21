import type { NetworkLocation, SpeedTestSizeMb } from '@tomato/constants';
import type { Paginated, SpeedTestRunView } from '@tomato/types';
import { apiClient } from '@/shared/lib/api-client';
import { toOffset } from '@/shared/lib/pagination';
import { PAGE_SIZE } from '@/shared/lib/pagination.constants';

export const networkService = {
  async listRuns(page: number) {
    const { data } = await apiClient.get<Paginated<SpeedTestRunView>>('/network/speed-test-runs', { params: { limit: PAGE_SIZE, offset: toOffset(page) } });
    return data;
  },

  /** Returns at once; follow it with `events`. All locations when `locations` is left out */
  async createRun(body: { sizeMb: SpeedTestSizeMb; locations?: NetworkLocation[] }) {
    const { data } = await apiClient.post<SpeedTestRunView>('/network/speed-test-runs', body);
    return data;
  },

  /** SSE of `SpeedTestEvent`; the caller closes it */
  events(runId: string) {
    return new EventSource(`${apiClient.defaults.baseURL}/network/speed-test-runs/${runId}/events`);
  },
};
