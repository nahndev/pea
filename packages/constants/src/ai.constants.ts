export const AiAgent = {
  TEMPLATE_EDITOR: 'template-editor',
} as const;

export type AiAgent = (typeof AiAgent)[keyof typeof AiAgent];
