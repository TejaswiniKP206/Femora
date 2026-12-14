import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setUnauthorizedHandler, unwrap } from '../services/api';
import { useDemo } from './DemoContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const demo = useDemo();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // A demo session is not an account: it never grants access to real endpoints.
    if (demo.active) {
      setUser(null);
      setLoading(false);
      return undefined;
    }
    setUnauthorizedHandler(() => setUser(null));
    let active = true;
    (async () => {
      try {
        let res;
        try {
          res = await api.get('/auth/me');
        } catch (err) {
          if (err.response?.status !== 401) throw err;
          res = await api.post('/auth/refresh'); // access token may simply have expired
        }
        if (active) setUser(unwrap(res).user);
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [demo.active]);

  // Signing in or registering always exits any active demo first, so a real
  // session and a demo session can never be mixed in one tab.
  const login = useCallback(
    async (credentials) => {
      if (demo.active) await demo.endDemo();
      const res = await api.post('/auth/login', credentials);
      setUser(unwrap(res).user);
    },
    [demo]
  );

  const register = useCallback(
    async (payload) => {
      if (demo.active) await demo.endDemo();
      const res = await api.post('/auth/register', payload);
      setUser(unwrap(res).user);
    },
    [demo]
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      // While a demo is running the effective "session" is the fictional persona,
      // flagged isDemo so the UI can label it and keep it read-only.
      user: demo.active ? { ...demo.user, isDemo: true } : user,
      realUser: user,
      isDemo: demo.active,
      setUser,
      loading: loading || demo.loading,
      login,
      register,
      logout,
    }),
    [user, demo.active, demo.user, demo.loading, loading, login, register, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
};
