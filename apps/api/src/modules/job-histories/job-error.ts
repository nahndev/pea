import { HttpException } from '@nestjs/common';
import { ErrorCode, HttpStatusErrorCode } from '@tomato/constants';
import type { JobHistoryError } from '@tomato/types';

const ERROR_CODES = new Set<string>(Object.values(ErrorCode));

const codeOf = (exception: HttpException): ErrorCode => {
  const payload = exception.getResponse();
  const code = typeof payload === 'object' && payload !== null ? (payload as { code?: unknown }).code : undefined;
  if (typeof code === 'string' && ERROR_CODES.has(code)) return code as ErrorCode;
  return HttpStatusErrorCode[exception.getStatus()] ?? ErrorCode.INTERNAL_SERVER_ERROR;
};

/** Error code of an `HttpException`, else `INTERNAL_SERVER_ERROR` with the raw message */
export function toJobError(error: unknown, taskId?: string): JobHistoryError {
  const task = taskId ? { taskId } : {};
  if (error instanceof HttpException) return { ...task, code: codeOf(error) };
  return { ...task, code: ErrorCode.INTERNAL_SERVER_ERROR, detail: error instanceof Error ? error.message : String(error) };
}
