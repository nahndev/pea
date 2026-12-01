'use client';

import type { SubjectView } from '@tomato/types';
import { useSubjectText } from '../hooks/use-lookup-text';

interface SubjectTextProps {
  subject: SubjectView;
}

/** Subject with its parts expanded and its context tokens shown as lookup displays */
export function SubjectText({ subject }: SubjectTextProps) {
  return useSubjectText()(subject);
}
