import type { ResourceType } from '@tomato/constants';

export interface ResourceSummary {
  id: string;
  name: string;
  type: ResourceType;
}

export interface ResourceView extends ResourceSummary {
  filePattern: string;
  dateFormat: string;
  timeFormat: string;
  jobCount: number;
  createdAt: string;
  updatedAt: string;
}
