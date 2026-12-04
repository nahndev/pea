'use client';

import { CopilotKitProvider } from '@copilotkit/react-core/v2';
import type { ReactNode } from 'react';
import { AI_RUNTIME_URL } from '../lib/api-client';

/** CopilotKit for the AI features; mount it only where AI is used */
export function AiProvider({ children }: { children: ReactNode }) {
  return (
    <CopilotKitProvider runtimeUrl={AI_RUNTIME_URL} enableInspector={false}>
      {children}
    </CopilotKitProvider>
  );
}
