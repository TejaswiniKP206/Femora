import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Heart, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { HEALTH_DISCLAIMER } from '../components/common/ui';

const links = [
  ['/about', 'About'],
  ['/features', 'Features'],
  ['/resources', 'Learn'],
  ['/privacy', 'Privacy & disclaimer'],
];

export function Brand({ to = '/' }) {
  return (
    <Link to={to} className="flex items-center gap-2 font-display text-2xl">
      <span className="grid h-8 w-8 place-items-center rounded-full bg-rose-100 text-rose-700">
        <Heart size={16} aria-hidden />
      </span>
      Femora
    </Link>
  );
}

export default function PublicLayout() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const navCls = ({ isActive }) => `rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-surface-blush font-medium text-lavender-700' : 'text-ink-soft hover:bg-surface-lavender hover:text-ink'}`;

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-surface-elevated focus:p-2">
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Brand />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {links.map(([to, label]) => (
              <NavLink key={to} to={to} className={navCls}>
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="hidden items-center gap-2 md:flex">
            {user ? (
              <Link to="/app" className="btn-primary">Open dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="btn-ghost">Log in</Link>
                <Link to="/register" className="btn-primary">Create account</Link>
              </>
            )}
          </div>
          <button className="btn-ghost md:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Toggle menu">
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        {open && (
          <nav className="flex flex-col gap-1 border-t border-line px-4 py-3 md:hidden" aria-label="Mobile">
            {links.map(([to, label]) => (
              <NavLink key={to} to={to} className={navCls} onClick={() => setOpen(false)}>
                {label}
              </NavLink>
            ))}
            {user ? (
              <Link to="/app" className="btn-primary mt-2" onClick={() => setOpen(false)}>Open dashboard</Link>
            ) : (
              <div className="mt-2 flex gap-2">
                <Link to="/login" className="btn-secondary flex-1" onClick={() => setOpen(false)}>Log in</Link>
                <Link to="/register" className="btn-primary flex-1" onClick={() => setOpen(false)}>Sign up</Link>
              </div>
            )}
          </nav>
        )}
      </header>
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-line bg-cream">
        <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-ink-soft">
          <p className="max-w-3xl">{HEALTH_DISCLAIMER}</p>
          <p className="mt-3 text-xs text-ink-faint">If you think you may be having a medical emergency, contact your local emergency services.</p>
        </div>
      </footer>
    </div>
  );
}
