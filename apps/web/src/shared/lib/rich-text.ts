import { RichTextTokenType } from './rich-text.constants';

export interface RichTextToken {
  type: RichTextTokenType;
  text: string;
  /** Compound tokens only: `head + tail === text`, e.g. `POST` + ` /api`, `App\` + `Message`, `5000` + `ms` */
  head?: string;
  tail?: string;
}

/** Earlier groups win: an endpoint holds a path, a code line holds a path, a measure holds a number */
const TOKEN_PATTERN = new RegExp(
  [
    String.raw`(?<endpoint>\b(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s+\/(?:[^\s,;)]*[^\s,;).])?)`,
    String.raw`(?<codeLine>(?<![\w/.-])(?:[\w.-]+\/)*[\w-]+\.[A-Za-z]\w*:\d+(?::\d+)?)`,
    String.raw`(?<className>(?<![\w\\])\\?[A-Z]\w*(?:\\[A-Za-z_]\w*)+)`,
    String.raw`(?<path>(?<![\w/.-])\/[\w{}:-]+(?:[.\/][\w{}:-]+)*\/?|(?<![\w/.-])[\w-]+(?:\/[\w.-]+)+\.[A-Za-z]\w*)`,
    String.raw`(?<measure>(?<![\w.,-])\d+(?:[.,]\d+)*\s?(?:ms|µs|us|ns|min|s|h|KB|MB|GB|kB|B)(?![\w])|(?<![\w.,-])\d+(?:[.,]\d+)*\s?%)`,
    String.raw`(?<number>(?<![\w/.,-])\d+(?:[.,]\d+)*(?![\w/]))`,
  ].join('|'),
  'g',
);

const compound = (type: RichTextTokenType, text: string, splitAt: number): RichTextToken => ({
  type,
  text,
  head: text.slice(0, splitAt),
  tail: text.slice(splitAt),
});

const toToken = (text: string, groups: Record<string, string | undefined>): RichTextToken => {
  if (groups.endpoint) return compound(RichTextTokenType.ENDPOINT, text, text.search(/\s/));
  if (groups.codeLine) return compound(RichTextTokenType.CODE_LINE, text, text.search(/:\d+(?::\d+)?$/));
  if (groups.className) return compound(RichTextTokenType.CLASS, text, text.lastIndexOf('\\') + 1);
  if (groups.path) return { type: RichTextTokenType.PATH, text };
  if (groups.measure) return compound(RichTextTokenType.MEASURE, text, text.search(/[^\d.,]/));
  return { type: RichTextTokenType.NUMBER, text };
};

/** Splits a text (issue title, subject) into plain text and the values worth formatting */
export function tokenizeRichText(text: string): RichTextToken[] {
  const tokens: RichTextToken[] = [];
  let cursor = 0;
  for (const match of text.matchAll(TOKEN_PATTERN)) {
    if (match.index > cursor) tokens.push({ type: RichTextTokenType.TEXT, text: text.slice(cursor, match.index) });
    tokens.push(toToken(match[0], match.groups ?? {}));
    cursor = match.index + match[0].length;
  }
  if (cursor < text.length) tokens.push({ type: RichTextTokenType.TEXT, text: text.slice(cursor) });
  return tokens;
}
