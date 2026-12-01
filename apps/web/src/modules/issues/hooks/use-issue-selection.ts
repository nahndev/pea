import type { IssueView } from '@tomato/types';
import { useCallback, useSyncExternalStore } from 'react';
import { ISSUE_SELECTION_STORAGE_PREFIX } from '../issues.constants';
import {
  EMPTY_SELECTION,
  type IssueSelection,
  parseIssueSelection,
  refreshIssueSelection,
  serializeIssueSelection,
} from '../issue-selection';

/** In-memory copy per storage key, so the selection still works when storage is unavailable */
const selections = new Map<string, IssueSelection>();
const listeners = new Set<() => void>();

const notify = () => listeners.forEach((listener) => listener());

const read = (key: string): IssueSelection => {
  let selection = selections.get(key);
  if (!selection) {
    try {
      selection = parseIssueSelection(localStorage.getItem(key));
    } catch {
      selection = EMPTY_SELECTION;
    }
    selections.set(key, selection);
  }
  return selection;
};

const write = (key: string, selection: IssueSelection) => {
  selections.set(key, selection);
  try {
    if (selection.size > 0) localStorage.setItem(key, serializeIssueSelection(selection));
    else localStorage.removeItem(key);
  } catch {
    // unavailable or full storage: keep it in memory for this tab
  }
  notify();
};

/** Keeps other tabs in sync */
const handleStorage = ({ key, newValue }: StorageEvent) => {
  if (key === null) selections.clear();
  else if (key.startsWith(ISSUE_SELECTION_STORAGE_PREFIX)) selections.set(key, parseIssueSelection(newValue));
  else return;
  notify();
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener('storage', handleStorage);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener('storage', handleStorage);
  };
};

/** Checked issues of an analysis, saved in local storage */
export const useIssueSelection = (analysisId: string) => {
  const key = `${ISSUE_SELECTION_STORAGE_PREFIX}${analysisId}`;
  const selected = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => EMPTY_SELECTION,
  );

  const toggle = useCallback(
    (issues: IssueView[], isChecked: boolean) => {
      const next = new Map(read(key));
      for (const issue of issues) {
        if (isChecked) next.set(issue.id, issue);
        else next.delete(issue.id);
      }
      write(key, next);
    },
    [key],
  );

  const clear = useCallback(() => write(key, EMPTY_SELECTION), [key]);

  /** Swaps saved copies for the ones just loaded */
  const refresh = useCallback(
    (issues: IssueView[]) => {
      const current = read(key);
      const next = refreshIssueSelection(current, issues);
      if (next !== current) write(key, next);
    },
    [key],
  );

  return { selected, toggle, clear, refresh };
};
