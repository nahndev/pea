'use client';

import type { AnalysisSchema } from '@tomato/constants';
import { createContext, useContext } from 'react';
import { ISSUE_TEMPLATE_PLACEHOLDER_EXAMPLES } from '../platforms.constants';

/** The schema of the template being edited, for the placeholder examples */
export const TemplateSchemaContext = createContext<AnalysisSchema | null>(null);

/** Example value of a placeholder for the edited schema; links on this app */
export const usePlaceholderExample = () => {
  const schema = useContext(TemplateSchemaContext);
  return (placeholder: string): string | undefined => {
    if (!schema) return undefined;
    const example = (ISSUE_TEMPLATE_PLACEHOLDER_EXAMPLES[schema] as Record<string, string>)[placeholder];
    return example?.startsWith('/') && typeof window !== 'undefined' ? `${window.location.origin}${example}` : example;
  };
};
