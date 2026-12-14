import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Spinner } from './ui';

/**
 * Guards /app. Access is granted to a signed-in account OR an active read-only
 * demo session — both are distinguishable and never interchangeable: the demo
 * exposes only `/api/demo/*` data, and role-restricted routes remain closed to
 * demo visitors.
 */
export default function ProtectedRoute({ roles }) {
  const { user, loading, isDemo } = useAuth();
  const location = useLocation();

  if (loading) return <Spinner label="Checking your session…" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (isDemo && roles) return <Navigate to="/app" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/app" replace />;
  return <Outlet />;
}
