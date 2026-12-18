'use client';

import type { NetworkLocation } from '@tomato/constants';
import type { SpeedTestResult } from '@tomato/types';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle, Skeleton } from '@tomato/ui';
import { MapPinIcon } from 'lucide-react';
import { StatusBadge, type StatusStyle } from '@/shared/components/status-badge';
import { getApiError } from '@/shared/lib/api-client';
import { getErrorMessage } from '@/shared/lib/error-messages';
import { formatDuration, formatFileSize } from '@/shared/lib/format';
import { NETWORK_LOCATION_INFO } from '../network.constants';
import { formatMbps } from '../network.format';

interface SpeedTestCardProps {
  location: NetworkLocation;
  result: SpeedTestResult | undefined;
  error: unknown;
  isRunning: boolean;
}

const statusOf = ({ result, error, isRunning }: Omit<SpeedTestCardProps, 'location'>): StatusStyle => {
  if (isRunning) return { label: 'Testing', intent: 'info' };
  if (error) return { label: 'Failed', intent: 'danger' };
  if (result) return { label: 'Done', intent: 'success' };
  return { label: 'Waiting', intent: 'neutral' };
};

export function SpeedTestCard({ location, result, error, isRunning }: SpeedTestCardProps) {
  const { provider, city, country, host } = NETWORK_LOCATION_INFO[location];
  const details = result
    ? [
        { label: 'Latency', value: formatDuration(result.latencyMs) },
        { label: 'Downloaded', value: formatFileSize(result.bytes) },
        { label: 'Duration', value: formatDuration(result.durationMs) },
        { label: 'Speed', value: `${formatFileSize(result.bytesPerSecond)}/s` },
      ]
    : [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPinIcon aria-hidden className="size-4 text-muted-foreground" />
          {city}, {country}
        </CardTitle>
        <CardDescription className="truncate">{provider} · {host}</CardDescription>
        <CardAction>
          <StatusBadge style={statusOf({ result, error, isRunning })} hasDot />
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {isRunning ? <Skeleton className="h-9 w-40" /> : null}
        {!isRunning && error ? <p className="text-sm text-destructive">{getErrorMessage(getApiError(error).code)}</p> : null}
        {!isRunning && !error && result ? <p className="text-3xl font-semibold tabular-nums">{formatMbps(result.bytesPerSecond)}</p> : null}
        {!isRunning && !error && !result ? <p className="text-3xl font-semibold text-muted-foreground">—</p> : null}
        {details.length ? (
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {details.map(({ label, value }) => (
              <div key={label}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-medium tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </CardContent>
    </Card>
  );
}
