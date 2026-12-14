import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { demoGet, demoApi } from '../services/demoApi';

/**
 * Demo session.
 *
 * - A demo session lives in sessionStorage under its own key, so it can never be
 *   confused with the HTTP-only auth cookies used by real accounts. Refreshing
 *   the tab keeps the demo; closing it ends the demo.
 * - `isDemoSessionActive()` is read by the shared data hooks while it is true,
 *   requests go to the read-only `/api/demo/*` endpoints and writes are blocked
 *   client-side. The same components and layouts therefore render the demo
 *   dataset, which is exactly what makes the demo representative.
 * - Ending or resetting a demo only clears demo state: it never calls the auth
 *   logout endpoint, so unrelated signed-in sessions are untouched.
 */
const DemoContext = createContext(null);
const STORAGE_KEY = 'femora.demo.session';

let demoApiMode = false;
export const isDemoSessionActive = () => demoApiMode;

export function DemoProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  const booted = useRef(false);

  const persist = (value) => {
    try {
      if (value) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(value));
      else sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* storage can be unavailable in private modes — the demo still works in memory */
    }
  };

  const setMode = (on) => {
    demoApiMode = on;
  };

  // Rehydrate from sessionStorage so a refresh preserves the demo experience.
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    let saved = null;
    try {
      saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null');
    } catch {
      saved = null;
    }
    (async () => {
      if (saved?.startedAt) {
        try {
          const res = await demoGet('/session');
          const data = res.data.data;
          setMode(true);
          setSession({ ...data, startedAt: saved.startedAt });
        } catch {
          // Unreachable or stale demo: fall back cleanly instead of half-loading.
          persist(null);
          setMode(false);
          setNotice('Your demo session could not be restored. You can start a new demo at any time.');
        }
      }
      setLoading(false);
    })();
  }, []);

  const startDemo = useCallback(async () => {
    const res = await demoGet('/session');
    const next = { ...res.data.data, startedAt: new Date().toISOString() };
    setMode(true);
    setSession(next);
    persist(next);
    return next;
  }, []);

  const resetDemo = useCallback(async () => {
    await demoApi.post('/demo/session/reset');
    const res = await demoGet('/session');
    const next = { ...res.data.data, startedAt: new Date().toISOString() };
    setSession(next);
    persist(next);
    return next;
  }, []);

  const endDemo = useCallback(async () => {
    try {
      await demoApi.delete('/demo/session');
    } finally {
      setMode(false);
      setSession(null);
      persist(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      active: Boolean(session),
      loading,
      user: session?.user ?? null,
      dataset: session?.dataset ?? null,
      disclosure: session?.demo?.disclosure ?? null,
      notice,
      dismissNotice: () => setNotice(null),
      startDemo,
      resetDemo,
      endDemo,
    }),
    [session, loading, notice, startDemo, resetDemo, endDemo]
  );

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export const useDemo = () => {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error('useDemo must be used inside <DemoProvider>');
  return ctx;
};
