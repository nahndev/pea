export interface TodoView {
  id: string;
  /** The line as typed */
  raw: string;
  /** `raw` without its time info */
  title: string;
  startAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TodoTagView {
  id: string;
  /** Lowercase, without `#` */
  name: string;
  /** `#rrggbb` */
  color: string;
  createdAt: string;
  updatedAt: string;
}
