export interface TodoRange {
  from: string;
  to: string;
}

/** A typed line, with its title and start time */
export interface TodoDraft {
  raw: string;
  title: string;
  startAt: Date | null;
}

export interface TodoTagInput {
  name: string;
  color: string;
}

export interface TodoHandlers {
  onToggle: (id: string, isCompleted: boolean) => void;
  onDelete: (id: string) => void;
  onEdit: (id: string, draft: TodoDraft) => void;
}

/** Today's progress */
export interface TodoSummary {
  total: number;
  doneCount: number;
}
