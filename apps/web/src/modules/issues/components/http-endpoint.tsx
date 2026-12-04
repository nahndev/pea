import { cn } from '@tomato/ui';
import { DEFAULT_HTTP_METHOD_CLASS_NAME, HTTP_METHOD_CLASS_NAME } from '../issues.constants';

interface HttpEndpointProps {
  method: string;
  url: string;
  className?: string;
}

/** Method and URL in one box, like Postman's request bar */
export function HttpEndpoint({ method, url, className }: HttpEndpointProps) {
  return (
    <code className={cn('rounded-sm border bg-card py-0.5 font-mono font-normal break-all text-foreground', className)}>
      <span className={cn('border-r px-1.5 py-0.5 font-bold', HTTP_METHOD_CLASS_NAME[method] ?? DEFAULT_HTTP_METHOD_CLASS_NAME)}>{method}</span>
      <span className="px-1.5">{url}</span>
    </code>
  );
}
