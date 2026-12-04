'use client';

import { useCallback, useEffect, useRef } from 'react';
import { AUTO_SAVE_DELAY_MS } from '../platforms.constants';

/** Calls `save` once `revision` stops changing; a pending save runs on unmount */
export const useAutoSave = (revision: number, save: () => void) => {
  const saveRef = useRef(save);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    saveRef.current = save;
  });

  const cancel = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
  }, []);

  useEffect(() => {
    if (revision === 0) return;
    cancel();
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      saveRef.current();
    }, AUTO_SAVE_DELAY_MS);
  }, [revision, cancel]);

  useEffect(
    () => () => {
      if (!timerRef.current) return;
      clearTimeout(timerRef.current);
      saveRef.current();
    },
    [],
  );

  return { cancel };
};
