'use client';

import { useLookupText } from '../hooks/use-lookup-text';

interface LookupTextProps {
  text: string;
}

/** `text` with each `[dimension:<type>:<value>]` shown as the display of its lookup */
export function LookupText({ text }: LookupTextProps) {
  return useLookupText()(text);
}
