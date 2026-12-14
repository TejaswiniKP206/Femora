import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

vi.mock('../services/demoApi', async () => {
  const actual = await vi.importActual('../services/demoApi');
  return {
    ...actual,
    demoGet: vi.fn(),
    demoApi: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
  };
});

vi.mock('../services/api', async () => {
  const actual = await vi.importActual('../services/api');
  return { ...actual, api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() } };
});

import { demoGet, demoApi } from '../services/demoApi';
import { api } from '../services/api';
import { DemoProvider } from '../context/DemoContext';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import ProtectedRoute from '../components/common/ProtectedRoute';
import { Login } from '../pages/AuthPages';
import DemoIndicator from '../components/demo/DemoIndicator';
import MoodIllustration from '../components/illustrations/MoodIllustration';
import { MOODS } from '../utils/cyclePhases';

const ok = (data) => ({ data: { success: true, data } });

const demoSession = {
  user: { id: 'demo-ananya-sharma', displayName: 'Ananya Sharma', email: 'demo.ananya@femora.example', role: 'user', age: 25, wellness: {} },
  demo: { isDemo: true, disclosure: 'Fictional sample content.', readonly: true },
  dataset: { today: '2026-12-09', monthsCovered: 12, cyclesRecorded: 11, moodEntries: 240, symptomEntries: 110, painEntries: 31, communityPosts: 17 },
};

const unauth = () => {
  const e = new Error('401');
  e.response = { status: 401 };
  return e;
};

function renderAt(path, ui) {
  api.get.mockImplementation(async () => { throw unauth(); });
  api.post.mockImplementation(async () => { throw unauth(); });
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ToastProvider>
        <DemoProvider>
          <AuthProvider>{ui}</AuthProvider>
        </DemoProvider>
      </ToastProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
});

describe('demo entry from the login page', () => {
  it('offers Explore Demo with supporting text and enters the app without an account', async () => {
    demoGet.mockImplementation(async (url) => {
      if (url === '/session') return ok(demoSession);
      throw new Error(url);
    });

    renderAt('/login', (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/app" element={<div>Demo dashboard</div>} />
      </Routes>
    ));

    expect(await screen.findByRole('button', { name: /explore demo/i })).toBeInTheDocument();
    expect(screen.getByText(/without creating an account/i)).toBeInTheDocument();
    // The normal sign-in form is untouched.
    expect(screen.getByRole('button', { name: /^Log in$/ })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /explore demo/i }));
    expect(await screen.findByText('Demo dashboard')).toBeInTheDocument();
    expect(demoGet).toHaveBeenCalledWith('/session');
    // Entering a demo never calls a production data endpoint (only the
    // ordinary session-refresh probe that precedes it).
    expect(api.post.mock.calls.filter(([url]) => !url.startsWith('/auth/'))).toHaveLength(0);
  });

  it('routes protected pages to the login page when no demo or account exists', async () => {
    renderAt('/app', (
      <Routes>
        <Route path="/login" element={<div>Login page</div>} />
        <Route path="/app" element={<ProtectedRoute />}>
          <Route index element={<div>Secret</div>} />
        </Route>
      </Routes>
    ));
    expect(await screen.findByText('Login page')).toBeInTheDocument();
    expect(screen.queryByText('Secret')).not.toBeInTheDocument();
  });
});

describe('demo session handling', () => {
  it('restores a demo session from sessionStorage on refresh', async () => {
    sessionStorage.setItem('femora.demo.session', JSON.stringify({ startedAt: '2026-12-09T09:00:00Z' }));
    demoGet.mockImplementation(async (url) => {
      if (url === '/session') return ok(demoSession);
      throw new Error(url);
    });

    renderAt('/app', (
      <Routes>
        <Route path="/app" element={<ProtectedRoute />}>
          <Route index element={<DemoIndicator />} />
        </Route>
      </Routes>
    ));

    expect(await screen.findByText(/Exploring Femora · Demo Account/)).toBeInTheDocument();
    expect(screen.getByText(/fictional sample wellness account/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /reset demo/i })).toBeInTheDocument();
  });

  it('clears an unrestorable demo session instead of half-loading it', async () => {
    sessionStorage.setItem('femora.demo.session', JSON.stringify({ startedAt: '2026-12-09T09:00:00Z' }));
    demoGet.mockRejectedValue(new Error('offline'));

    renderAt('/app', (
      <Routes>
        <Route path="/login" element={<div>Login page</div>} />
        <Route path="/app" element={<ProtectedRoute />}>
          <Route index element={<div>Secret</div>} />
        </Route>
      </Routes>
    ));

    expect(await screen.findByText('Login page')).toBeInTheDocument();
    expect(sessionStorage.getItem('femora.demo.session')).toBeNull();
  });

  it('reset never touches authentication and restores the seeded state', async () => {
    sessionStorage.setItem('femora.demo.session', JSON.stringify({ startedAt: '2026-12-09T09:00:00Z' }));
    demoGet.mockImplementation(async () => ok(demoSession));
    demoApi.post.mockResolvedValue(ok({ message: 'reset' }));

    renderAt('/app', (
      <Routes>
        <Route path="/app" element={<ProtectedRoute />}>
          <Route index element={<DemoIndicator />} />
        </Route>
      </Routes>
    ));

    await userEvent.click(await screen.findByRole('button', { name: /reset demo/i }));
    await waitFor(() => expect(demoApi.post).toHaveBeenCalledWith('/demo/session/reset'));
    expect(api.post.mock.calls.filter(([url]) => !url.startsWith('/auth/'))).toHaveLength(0);
  });
});

describe('mood illustration system', () => {
  it('renders a distinct inline SVG for all ten moods with no emoji', () => {
    expect(MOODS).toHaveLength(10);
    const shapes = new Set();
    for (const mood of MOODS) {
      const { container, unmount } = render(<MoodIllustration mood={mood.value} title={`${mood.label} mood`} />);
      const svg = container.querySelector('svg');
      expect(svg).not.toBeNull();
      expect(svg).toHaveAttribute('aria-label', `${mood.label} mood`);
      // Illustrations are vector only: no text nodes that could fall back to emoji glyphs.
      expect(svg.querySelector('text')).toBeNull();
      shapes.add(svg.innerHTML);
      unmount();
    }
    // Every mood is visually distinct.
    expect(shapes.size).toBe(10);
    expect(MOODS.every((m) => !('emoji' in m))).toBe(true);
  });
});
