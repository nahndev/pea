/** Kinds of text a rich text is split into, each formatted on its own */
export const RichTextTokenType = {
  TEXT: 'text',
  NUMBER: 'number',
  MEASURE: 'measure',
  ENDPOINT: 'endpoint',
  PATH: 'path',
  CLASS: 'class',
  CODE_LINE: 'code_line',
} as const;

export type RichTextTokenType = (typeof RichTextTokenType)[keyof typeof RichTextTokenType];
