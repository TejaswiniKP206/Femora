import { useCallback, useEffect, useRef, useState } from 'react';
import { api, getErrorMessage, unwrap } from '../services/api';
import { demoGet } from '../services/demoApi';
import { isDemoSessionActive } from '../context/DemoContext';

/**
 * GET helper returning { data, meta, loading, error, reload }.
 * Pass `null` as url to skip fetching.
 *
 * When a demo session is active the identical call is routed to the read-only
 * `/api/demo/*` endpoints, so the same pages and components render demo data
 * without any second UI.
 */
export function useFetch(url, params) {
  const [state, setState] = useState({ data: null, meta: null, loading: Boolean(url), error: null });
  const key = JSON.stringify([url, params]);
  const seq = useRef(0);

  const load = useCallback(async () => {
    if (!url) return;
    const id = ++seq.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const res = isDemoSessionActive() ? await demoGet(url, params) : await api.get(url, { params });
      if (id === seq.current) setState({ data: unwrap(res), meta: res.data.meta ?? null, loading: false, error: null });
    } catch (err) {
      if (id === seq.current) setState({ data: null, meta: null, loading: false, error: getErrorMessage(err) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}
