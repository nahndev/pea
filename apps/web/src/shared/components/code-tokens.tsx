import { cn } from "@tomato/ui";
import Prism from "prismjs";
import "prismjs/components/prism-log";
import "prismjs/components/prism-sql";
import type { ReactNode } from "react";

/** Prism's log grammar plus what error groups hold: `<service>: <PHP class> at <file>:<line>` */
Prism.languages["issue-log"] ??= Prism.languages.extend("log", {});
Prism.languages.insertBefore("issue-log", "string", {
  service: /^[\w.-]+(?=: )/,
  "class-name": {
    pattern: /\\?\b[A-Z]\w*(?:\\[A-Za-z_]\w*)+/,
    inside: { namespace: /^.*\\/ },
  },
  "code-line": {
    pattern: /(?:[\w.-]+\/)*[\w-]+\.[A-Za-z]\w*(?::\d+| line \d+)/,
    inside: { "line-number": /(?::| line )\d+$/ },
  },
});

export type CodeLanguage = "sql" | "issue-log";

const tokenClassName = ({ type, alias }: Prism.Token) =>
  cn(tokenTypeClassName(type), ...[alias ?? []].flat().map(tokenTypeClassName));

/** Theme colors of a Prism token type or alias */
function tokenTypeClassName(type: string) {
  switch (type) {
    case "keyword":
      return "font-bold text-primary";
    case "function":
    case "identifier":
    case "code-line":
    case "file-path":
    case "url":
    case "domain":
    case "property":
      return "text-info-soft-foreground";
    case "string":
      return "text-success-soft-foreground";
    case "number":
    case "boolean":
    case "null":
      return "text-warning-soft-foreground";
    case "variable":
      return "text-accent-soft-foreground";
    case "service":
      return "font-semibold text-accent-soft-foreground";
    case "class-name":
    case "exception":
    case "important":
      return "font-semibold text-danger-soft-foreground";
    case "warning":
      return "font-semibold text-warning-soft-foreground";
    case "namespace":
      return "font-normal text-muted-foreground";
    case "line-number":
      return "font-semibold text-primary";
    case "comment":
      return "italic text-muted-foreground";
    case "operator":
    case "punctuation":
    case "date":
    case "time":
      return "text-muted-foreground";
    default:
      return undefined;
  }
}

const renderStream = (stream: Prism.TokenStream): ReactNode => {
  if (typeof stream === "string") return stream;
  if (Array.isArray(stream))
    return stream.map((part, index) => <TokenPart key={index} token={part} />);
  return <TokenPart token={stream} />;
};

function TokenPart({ token }: { token: string | Prism.Token }) {
  if (typeof token === "string") return token;
  return (
    <span className={tokenClassName(token)}>{renderStream(token.content)}</span>
  );
}

/** Highlighted with Prism tokens rendered as React nodes, colored by the theme */
export function CodeTokens({
  code,
  language,
}: {
  code: string;
  language: CodeLanguage;
}) {
  return renderStream(Prism.tokenize(code, Prism.languages[language]));
}
