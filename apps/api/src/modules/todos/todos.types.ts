export interface TodoRange {
  from?: Date;
  to?: Date;
}

export interface TodoUpdate {
  raw?: string;
  title?: string;
  startAt?: Date | null;
  completedAt?: Date | null;
}
