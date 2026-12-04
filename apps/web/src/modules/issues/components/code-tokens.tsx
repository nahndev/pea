import { cn } from '@tomato/ui';
import Prism from 'prismjs';
import 'prismjs/components/prism-sql';
import 'prismjs/components/prism-log';
import type { ReactNode } from 'react';
import { CODE_TOKEN_CLASS_NAME } from '../issues.constants';

/** Prism's log grammar plus what error groups hold: `<service>: <PHP class> at <file>:<line>` */
Prism.languages['issue-log'] ??= Prism.languages.extend('log', {});
Prism.languages.insertBefore('issue-log', 'string', {
  service: /^[\w.-]+(?=: )/,
  'class-name': { pattern: /\\?\b[A-Z]\w*(?:\\[A-Za-z_]\w*)+/, inside: { namespace: /^.*\\/ } },
  'code-line': { pattern: /(?:[\w.-]+\/)*[\w-]+\.[A-Za-z]\w*(?::\d+| line \d+)/, inside: { 'line-number': /(?::| line )\d+$/ } },
});

export type CodeLanguage = 'sql' | 'issue-log';

const tokenClassName = ({ type, alias }: Prism.Token) => cn(CODE_TOKEN_CLASS_NAME[type], ...[alias ?? []].flat().map((name) => CODE_TOKEN_CLASS_NAME[name]));

const renderStream = (stream: Prism.TokenStream): ReactNode => {
  if (typeof stream === 'string') return stream;
  if (Array.isArray(stream)) return stream.map((part, index) => <TokenPart key={index} token={part} />);
  return <TokenPart token={stream} />;
};

function TokenPart({ token }: { token: string | Prism.Token }) {
  if (typeof token === 'string') return token;
  return <span className={tokenClassName(token)}>{renderStream(token.content)}</span>;
}

/** Highlighted with Prism tokens rendered as React nodes, colored by the theme */
export function CodeTokens({ code, language }: { code: string; language: CodeLanguage }) {
  return renderStream(Prism.tokenize(code, Prism.languages[language]));
}
