import type { DesktopError } from './desktop.constants';

export class DesktopException extends Error {
  constructor(
    readonly code: DesktopError,
    readonly detail?: string,
    options?: ErrorOptions,
  ) {
    super(detail ? `${code}: ${detail}` : code, options);
  }
}
