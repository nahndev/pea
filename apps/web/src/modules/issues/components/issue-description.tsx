import { tokenizeDescription, type DescriptionToken } from '../issue-description';
import { DescriptionTokenType } from '../issues.constants';
import { HttpEndpoint } from './http-endpoint';

const CODE_CLASS_NAME = 'mx-0.5 rounded-sm border bg-muted px-1.5 py-0.5 font-mono font-normal break-all text-foreground';

/** Issue description with its numbers, endpoints, paths, classes and code lines formatted; keeps the parent's font size */
export function IssueDescription({ text }: { text: string }) {
  return tokenizeDescription(text).map((token, index) => <DescriptionPart key={index} token={token} />);
}

function DescriptionPart({ token: { type, text, head = '', tail = '' } }: { token: DescriptionToken }) {
  switch (type) {
    case DescriptionTokenType.NUMBER:
      return <strong className="font-semibold text-primary tabular-nums">{text}</strong>;
    case DescriptionTokenType.MEASURE:
      return (
        <strong className="font-semibold text-primary tabular-nums">
          {head}
          <span className="font-normal text-muted-foreground">{tail}</span>
        </strong>
      );
    case DescriptionTokenType.ENDPOINT:
      return <HttpEndpoint method={head} url={tail.trimStart()} className="mx-0.5" />;
    case DescriptionTokenType.PATH:
      return <code className={CODE_CLASS_NAME}>{text}</code>;
    case DescriptionTokenType.CLASS:
      return (
        <code className={CODE_CLASS_NAME} title={text}>
          <span className="text-muted-foreground">{head}</span>
          <span className="font-semibold">{tail}</span>
        </code>
      );
    case DescriptionTokenType.CODE_LINE:
      return (
        <code className={CODE_CLASS_NAME}>
          {head}
          <span className="font-semibold text-primary">{tail}</span>
        </code>
      );
    default:
      return text;
  }
}
