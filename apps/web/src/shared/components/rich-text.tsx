import type { ReactNode } from "react";
import { tokenizeRichText, type RichTextToken } from "../lib/rich-text";
import { RichTextTokenType } from "../lib/rich-text.constants";
import { HttpEndpoint } from "./http-endpoint";

/** Text with its numbers, endpoints, paths, classes and code lines formatted; keeps the parent's font size */
export function RichText({ text }: { text: string }) {
  return tokenizeRichText(text).map((token, index) => (
    <DescriptionPart key={index} token={token} />
  ));
}

function DescriptionPart({
  token: { type, text, head = "", tail = "" },
}: {
  token: RichTextToken;
}) {
  switch (type) {
    case RichTextTokenType.NUMBER:
      return (
        <strong className="font-semibold text-primary tabular-nums">
          {text}
        </strong>
      );
    case RichTextTokenType.MEASURE:
      return (
        <strong className="font-semibold text-primary tabular-nums">
          {head}
          <span className="font-normal text-muted-foreground">{tail}</span>
        </strong>
      );
    case RichTextTokenType.ENDPOINT:
      return (
        <HttpEndpoint method={head} url={tail.trimStart()} className="mx-0.5" />
      );
    case RichTextTokenType.PATH:
      return <InlineCode>{text}</InlineCode>;
    case RichTextTokenType.CLASS:
      return (
        <InlineCode title={text}>
          <span className="text-muted-foreground">{head}</span>
          <span className="font-semibold">{tail}</span>
        </InlineCode>
      );
    case RichTextTokenType.CODE_LINE:
      return (
        <InlineCode>
          {head}
          <span className="font-semibold text-primary">{tail}</span>
        </InlineCode>
      );
    default:
      return text;
  }
}

function InlineCode({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <code
      title={title}
      className="mx-0.5 rounded-sm border bg-muted px-1.5 py-0.5 font-mono font-normal break-all text-foreground"
    >
      {children}
    </code>
  );
}
