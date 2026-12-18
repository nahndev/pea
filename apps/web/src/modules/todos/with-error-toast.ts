import { toast } from '@tomato/ui';
import { getApiError } from '@/shared/lib/api-client';
import { getErrorMessage } from '@/shared/lib/error-messages';

export const toastApiError = (error: unknown) => toast.error(getErrorMessage(getApiError(error).code));

/** Runs `action`, telling the user when it fails */
export const withErrorToast =
  <Args extends unknown[]>(action: (...args: Args) => Promise<void>) =>
  async (...args: Args) => {
    try {
      await action(...args);
    } catch (error) {
      toastApiError(error);
    }
  };
