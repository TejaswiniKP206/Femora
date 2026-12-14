import { useRef } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BookOpen, CalendarDays, BookHeart, LineChart, LogOut, Menu, Salad, ShieldCheck,
  Sparkles, Stethoscope, UserCog, Users, Activity, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDemo } from '../context/DemoContext';
import { Avatar } from '../components/common/ui';
import DemoIndicator from '../components/demo/DemoIndicator';
import { Brand } from './PublicLayout';

const nav = [
  ['/app', 'Overview', BookHeart, true],
  ['/app/cycles', 'Cycle Tracker', CalendarDays],
  ['/app/symptoms', 'Symptom Tracker', Activity],
  ['/app/insights', 'Insights & Trends', LineChart],
  ['/app/lifestyle', 'Diet & Lifestyle', Salad],
  ['/app/recommendations', 'Recommendations', Sparkles],
  ['/app/learn', 'Learn', BookOpen],
  ['/app/community', 'Community', Users],
  ['/app/telehealth', 'Telehealth', Stethoscope],
  ['/app/profile', 'Profile & Settings', UserCog],
];

export default function AppLayout() {
  const { user, logout, isDemo } = useAuth();
  const demo = useDemo();
  const navigate = useNavigate();
  const drawer = useRef(null);
  const closeMenu = () => drawer.current?.close();

  const items = [...nav];
  // Role-restricted pages stay closed to demo visitors.
  if (!isDemo && ['moderator', 'admin'].includes(user?.role)) items.splice(8, 0, ['/app/moderation', 'Moderation', ShieldCheck]);

  const linkCls = ({ isActive }) =>
    `flex min-h-10 items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${isActive ? 'bg-surface-blush font-bold text-lavender-700' : 'text-ink-soft hover:bg-surface-lavender hover:text-ink'}`;

  const leave = async () => {
    // Leaving a demo must not touch real authentication cookies.
    if (isDemo) {
      await demo.endDemo();
      navigate('/login', { replace: true });
      return;
    }
    await logout();
    navigate('/login');
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-5 pt-7">
        <Brand to="/app" />
        <p className="eyebrow mt-3">{isDemo ? 'Sample journey' : 'Wellness companion'}</p>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3" aria-label="App">
        {items.map(([to, label, Icon, end]) => (
          <NavLink key={to} to={to} end={end} className={linkCls} onClick={closeMenu}>
            <Icon size={17} strokeWidth={1.65} className="shrink-0 text-lavender-700" aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-line p-3">
        <div className="mb-2 flex items-center gap-2 px-2">
          <Avatar name={user?.displayName} />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{user?.displayName}</p>
            <p className="text-xs text-ink-soft">{isDemo ? 'Demo account · sample data' : 'Your wellness space'}</p>
          </div>
        </div>
        <button className="btn-ghost w-full justify-start" onClick={leave}>
          <LogOut size={18} aria-hidden /> {isDemo ? 'Exit demo' : 'Log out'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh lg:flex">
      <a href="#app-main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-surface-elevated focus:p-2">
        Skip to content
      </a>
      <aside className="hidden w-60 shrink-0 border-r border-line bg-cream lg:block">
        <div className="sticky top-0 h-dvh">{sidebar}</div>
      </aside>

      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-canvas/95 px-4 py-3 backdrop-blur lg:hidden">
        <Brand to="/app" />
        <button className="btn-ghost" onClick={() => drawer.current?.showModal()} aria-label="Open menu" aria-haspopup="dialog">
          <Menu size={22} />
        </button>
      </div>
      <dialog ref={drawer} aria-label="Navigation menu" className="fixed inset-y-0 left-0 right-auto m-0 h-dvh max-h-none w-72 max-w-[92vw] bg-canvas text-ink shadow-xl backdrop:bg-ink/40 lg:hidden" onClick={(e) => { if (e.target === e.currentTarget) closeMenu(); }}>
        <div className="relative h-full">
          <button className="btn-ghost absolute right-2 top-3" onClick={closeMenu} aria-label="Close menu" autoFocus><X size={20} /></button>
          {sidebar}
        </div>
      </dialog>

      <main id="app-main" className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">
        <div className="mx-auto max-w-6xl">
          <DemoIndicator />
          <Outlet />
          <p className="mt-10 border-t border-line pt-4 text-xs text-ink-muted">
            For information and self-management only — not medical advice. Speak to a qualified healthcare professional about diagnosis and treatment.
          </p>
        </div>
      </main>
    </div>
  );
}
