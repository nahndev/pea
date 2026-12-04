import { DescriptionTokenType } from './issues.constants';

export interface DescriptionToken {
  type: DescriptionTokenType;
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

const compound = (type: DescriptionTokenType, text: string, splitAt: number): DescriptionToken => ({
  type,
  text,
  head: text.slice(0, splitAt),
  tail: text.slice(splitAt),
});

const toToken = (text: string, groups: Record<string, string | undefined>): DescriptionToken => {
  if (groups.endpoint) return compound(DescriptionTokenType.ENDPOINT, text, text.search(/\s/));
  if (groups.codeLine) return compound(DescriptionTokenType.CODE_LINE, text, text.search(/:\d+(?::\d+)?$/));
  if (groups.className) return compound(DescriptionTokenType.CLASS, text, text.lastIndexOf('\\') + 1);
  if (groups.path) return { type: DescriptionTokenType.PATH, text };
  if (groups.measure) return compound(DescriptionTokenType.MEASURE, text, text.search(/[^\d.,]/));
  return { type: DescriptionTokenType.NUMBER, text };
};

/** Splits an issue description into plain text and the values worth formatting */
export function tokenizeDescription(text: string): DescriptionToken[] {
  const tokens: DescriptionToken[] = [];
  let cursor = 0;
  for (const match of text.matchAll(TOKEN_PATTERN)) {
    if (match.index > cursor) tokens.push({ type: DescriptionTokenType.TEXT, text: text.slice(cursor, match.index) });
    tokens.push(toToken(match[0], match.groups ?? {}));
    cursor = match.index + match[0].length;
  }
  if (cursor < text.length) tokens.push({ type: DescriptionTokenType.TEXT, text: text.slice(cursor) });
  return tokens;
}
