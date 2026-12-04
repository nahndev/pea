import { cn } from '@tomato/ui';

interface HttpEndpointProps {
  method: string;
  url: string;
  className?: string;
}

/** Method and URL in one box, like Postman's request bar */
export function HttpEndpoint({ method, url, className }: HttpEndpointProps) {
  return (
    <code className={cn('rounded-sm border bg-card py-0.5 font-mono font-normal break-all text-foreground', className)}>
      <span className={cn('border-r px-1.5 py-0.5 font-bold', methodClassName(method))}>{method}</span>
      <span className="px-1.5">{url}</span>
    </code>
  );
}

/** Like Postman: GET green, POST orange, PUT blue, PATCH accent, DELETE red */
function methodClassName(method: string) {
  switch (method) {
    case 'GET':
      return 'text-success-soft-foreground';
    case 'POST':
      return 'text-warning-soft-foreground';
    case 'PUT':
      return 'text-info-soft-foreground';
    case 'PATCH':
      return 'text-accent-soft-foreground';
    case 'DELETE':
      return 'text-danger-soft-foreground';
    default:
      return 'text-neutral-soft-foreground';
  }
}
