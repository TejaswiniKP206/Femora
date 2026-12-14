import { useCallback } from 'react';
import { useToast } from '../context/ToastContext';
import { isDemoSessionActive } from '../context/DemoContext';

/**
 * Mutation guard for demo mode.
 *
 * Every page-level write goes through this helper. When a demo session is
 * running it blocks the request entirely (no production call is ever made) and
 * explains the read-only behaviour, keeping temporary exploration honest and
 * isolated. Real sessions call the supplied action unchanged.
 */
export function useDemoGuard() {
  const toast = useToast();
  const guarded = useCallback(
    async (action, { message } = {}) => {
      if (isDemoSessionActive()) {
        toast.info(message || 'Demo mode is read-only — this sample journey is not saved. Use Reset demo to restore the seeded state.');
        return { blocked: true };
      }
      const result = await action();
      return { blocked: false, result };
    },
    [toast]
  );
  return guarded;
}
