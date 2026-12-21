'use client';

import type { NetworkLocation } from '@tomato/constants';
import type { SpeedTestResultView } from '@tomato/types';
import { Button, Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@tomato/ui';
import { MapPinIcon, PlayIcon } from 'lucide-react';
import { StatusBadge, type StatusStyle } from '@/shared/components/status-badge';
import { getErrorMessage } from '@/shared/lib/error-messages';
import { formatDateTime, formatDuration, formatFileSize } from '@/shared/lib/format';
import type { SpeedTestProgress } from '../hooks/use-speed-tests';
import { NETWORK_LOCATION_INFO } from '../network.constants';
import { formatMbps, speedOf } from '../network.format';

interface SpeedTestCardProps {
  location: NetworkLocation;
  /** Of the shown run */
  result: SpeedTestResultView | undefined;
  isTesting: boolean;
  /** In the running run, before its turn */
  isWaiting: boolean;
  /** While testing */
  progress: SpeedTestProgress | null;
  /** Tests this location alone; off while a run is going on */
  onRun: () => void;
  canRun: boolean;
}

const statusOf = ({ result, isTesting, isWaiting }: Pick<SpeedTestCardProps, 'result' | 'isTesting' | 'isWaiting'>): StatusStyle => {
  if (isTesting) return { label: 'Testing', intent: 'info' };
  if (isWaiting) return { label: 'Waiting', intent: 'neutral' };
  if (result?.errorCode) return { label: 'Failed', intent: 'danger' };
  if (result) return { label: 'Done', intent: 'success' };
  return { label: 'Not run', intent: 'neutral' };
};

function LiveProgress({ progress }: { progress: SpeedTestProgress | null }) {
  const ratio = progress ? Math.min(1, progress.bytes / progress.totalBytes) : 0;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-3xl font-semibold text-info tabular-nums">{progress ? formatMbps(progress.bytesPerSecond) : 'Connecting…'}</p>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(ratio * 100)}>
        <div className="h-full rounded-full bg-info transition-[width] duration-200" style={{ width: `${ratio * 100}%` }} />
      </div>
      <p className="text-xs text-muted-foreground tabular-nums">
        {progress ? `${formatFileSize(progress.bytes)} of ${formatFileSize(progress.totalBytes)} · ${formatDuration(progress.elapsedMs)}` : 'Waiting for the first bytes'}
      </p>
    </div>
  );
}

export function SpeedTestCard({ location, result, isTesting, isWaiting, progress, onRun, canRun }: SpeedTestCardProps) {
  const { provider, place, host } = NETWORK_LOCATION_INFO[location];
  const measure = isTesting || isWaiting || result?.errorCode ? null : result;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPinIcon aria-hidden className="size-4 text-muted-foreground" />
          {place}
        </CardTitle>
        <CardDescription className="truncate">{[provider, host, measure?.server].filter(Boolean).join(' · ')}</CardDescription>
        <CardAction className="flex items-center gap-2">
          <StatusBadge style={statusOf({ result, isTesting, isWaiting })} hasDot />
          <Button size="icon-sm" variant="outlined" aria-label={`Test ${place} only`} title={`Test ${place} only`} disabled={!canRun} onClick={onRun}>
            <PlayIcon aria-hidden />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {isTesting ? <LiveProgress progress={progress} /> : null}
        {!isTesting && !isWaiting && result?.errorCode ? <p className="text-sm text-danger">{getErrorMessage(result.errorCode)}</p> : null}
        {measure ? (
          <div className="flex flex-col gap-0.5">
            <p className="text-3xl font-semibold tabular-nums">{formatMbps(speedOf(measure))}</p>
            <p className="text-xs text-muted-foreground">{measure.steadyBytesPerSecond === null ? 'Average over the download' : 'Steady speed, without the connection ramp-up'}</p>
          </div>
        ) : null}
        {!isTesting && !result?.errorCode && !measure ? <p className="text-3xl font-semibold text-muted-foreground">—</p> : null}
        {measure ? (
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {measure.steadyBytesPerSecond === null ? null : (
              <div className="col-span-2">
                <dt className="text-muted-foreground">Average, like curl</dt>
                <dd className="font-medium tabular-nums">{formatMbps(measure.bytesPerSecond ?? 0)}</dd>
              </div>
            )}
            <div>
              <dt className="text-muted-foreground">Latency</dt>
              <dd className="font-medium tabular-nums">{formatDuration(measure.latencyMs ?? 0)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Downloaded</dt>
              <dd className="font-medium tabular-nums">{formatFileSize(measure.bytes ?? 0)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Duration</dt>
              <dd className="font-medium tabular-nums">{formatDuration(measure.durationMs ?? 0)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Tested at</dt>
              <dd className="font-medium tabular-nums">{formatDateTime(measure.testedAt)}</dd>
            </div>
          </dl>
        ) : null}
      </CardContent>
    </Card>
  );
}
