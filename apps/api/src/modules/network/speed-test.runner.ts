import { Injectable } from '@nestjs/common';
import { type NetworkLocation, SpeedTestEventType } from '@tomato/constants';
import type { SpeedTestEvent } from '@tomato/types';
import { Subject } from 'rxjs';

interface ActiveRun {
  locations: NetworkLocation[];
  events: Subject<SpeedTestEvent>;
  /** Replayed to a late subscriber: the saved results and the location being tested */
  snapshot: SpeedTestEvent[];
}

/** Runs in memory: one at a time, so they do not share the bandwidth */
@Injectable()
export class SpeedTestRunner {
  private readonly runs = new Map<string, ActiveRun>();
  private isReserved = false;

  /** Holds the slot while the run is created; `false` when a run is going on */
  reserve(): boolean {
    if (this.isReserved) return false;
    this.isReserved = true;
    return true;
  }

  release() {
    this.isReserved = false;
  }

  begin(runId: string, locations: NetworkLocation[]) {
    this.runs.set(runId, { locations, events: new Subject(), snapshot: [] });
  }

  isRunning(runId: string) {
    return this.runs.has(runId);
  }

  /** `null` once the run is over */
  locationsOf(runId: string) {
    return this.runs.get(runId)?.locations ?? null;
  }

  emit(runId: string, event: SpeedTestEvent) {
    const run = this.runs.get(runId);
    if (!run) return;
    if (event.type !== SpeedTestEventType.PROGRESS) run.snapshot.push(event);
    run.events.next(event);
  }

  end(runId: string) {
    this.emit(runId, { type: SpeedTestEventType.DONE });
    this.runs.get(runId)?.events.complete();
    this.runs.delete(runId);
    this.release();
  }

  /** What happened so far, then what comes; `null` once the run is over */
  watch(runId: string) {
    const run = this.runs.get(runId);
    return run ? { snapshot: [...run.snapshot], events: run.events.asObservable() } : null;
  }
}
