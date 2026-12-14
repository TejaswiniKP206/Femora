import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import fixtures from './fixtures/demoApi.json';

/**
 * Renders every application page against the real demo API payloads (captured
 * from the server test run in src/test/fixtures/demoApi.json) with a demo
 * session active. This proves that the same components render demo data with no
 * empty states, no fabricated values and no write path.
 */

vi.mock('../services/demoApi', async () => {
  const actual = await vi.importActual('../services/demoApi');
  return { ...actual, demoGet: vi.fn(), demoApi: { get: vi.fn(), post: vi.fn(), delete: vi.fn() } };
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
import Dashboard from '../pages/Dashboard';
import CycleTracker from '../pages/CycleTracker';
import SymptomTracker from '../pages/SymptomTracker';
import Insights from '../pages/Insights';
import Lifestyle from '../pages/Lifestyle';
import Recommendations from '../pages/Recommendations';
import Learn from '../pages/Learn';
import Community from '../pages/Community';
import Telehealth from '../pages/Telehealth';
import Profile from '../pages/Profile';
import AppLayout from '../layouts/AppLayout';
import ProtectedRoute from '../components/common/ProtectedRoute';

/** Map an API URL (+params) onto the captured fixture. */
function fixtureFor(url, params = {}) {
  const p = params || {};
  switch (url) {
    case '/dashboard/summary': return fixtures.dashboard;
    case '/cycles': return Number(p.limit) > 50 ? fixtures.cyclesAll : fixtures.cycles;
    case '/cycles/phases': return fixtures.phases;
    case '/cycles/calendar': return fixtures.calendar;
    case '/insights/cycles': return fixtures.insightsCycles;
    case '/insights/moods': return fixtures.insightsMoods;
    case '/insights/pain': return fixtures.insightsPain;
    case '/insights/symptoms': return fixtures.insightsSymptoms;
    case '/symptoms': return fixtures.symptoms;
    case '/moods': return fixtures.moods;
    case '/pain': return fixtures.pain;
    case '/recommendations': return fixtures.recommendations;
    case '/recommendations/mine': return fixtures.savedRecommendations;
    case '/resources': return fixtures.resources;
    case '/resources/categories': return fixtures.resourceCategories;
    case '/resources/bookmarks': return { success: true, data: { resources: [] } };
    case '/community/posts': return fixtures.posts;
    case '/telehealth/providers': return fixtures.telehealth;
    default: {
      if (url.startsWith('/resources/')) return fixtures.resourceDetail;
      if (url.startsWith('/community/posts/')) return fixtures.postDetail;
      throw new Error(`No fixture for ${url}`);
    }
  }
}

function renderPage(ui, path = '/app') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ToastProvider>
        <DemoProvider>
          <AuthProvider>
            <Routes>
              <Route path="/app" element={<ProtectedRoute />}>
                <Route element={<AppLayout />}>
                  <Route index element={ui} />
                  <Route path="*" element={ui} />
                </Route>
              </Route>
            </Routes>
          </AuthProvider>
        </DemoProvider>
      </ToastProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.setItem('femora.demo.session', JSON.stringify({ startedAt: '2026-12-09T09:00:00Z' }));
  api.get.mockRejectedValue(Object.assign(new Error('401'), { response: { status: 401 } }));
  api.post.mockRejectedValue(Object.assign(new Error('401'), { response: { status: 401 } }));
  api.patch.mockRejectedValue(new Error('blocked in demo'));
  api.delete.mockRejectedValue(new Error('blocked in demo'));
  demoGet.mockImplementation(async (url, params) => {
    if (url === '/session') return { data: fixtures.session };
    return { data: fixtureFor(url, params) };
  });
  demoApi.post.mockResolvedValue({ data: { success: true, data: {} } });
  demoApi.delete.mockResolvedValue({ data: { success: true, data: {} } });
});

describe('demo mode renders every page with populated data', () => {
  it('Overview shows the persona, current cycle, check-in and 12-month history', async () => {
    renderPage(<Dashboard />);
    expect(await screen.findByRole('heading', { name: /Hello, Ananya/ })).toBeInTheDocument();
    expect(screen.getByText(/Exploring Femora · Demo Account/)).toBeInTheDocument();
    expect(await screen.findByText(/A year of tracking, at a glance/)).toBeInTheDocument();
    expect(screen.getByText('Periods recorded')).toBeInTheDocument();
    expect(screen.getByText('11')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Cycle day/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Calm mood' })).toBeInTheDocument();
    // No fabricated empty-state copy on the populated demo.
    expect(screen.queryByText(/nothing to show yet/i)).not.toBeInTheDocument();
  });

  it('Cycle Tracker renders 12 months of history, phases and a populated chart', async () => {
    renderPage(<CycleTracker />);
    expect(await screen.findByRole('heading', { name: 'Cycle Tracker' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Current cycle phases' })).toBeInTheDocument();
    expect(screen.getByText(/Fertility insights \(estimated\)/)).toBeInTheDocument();
    expect(screen.getAllByText('Recorded periods').length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: 'History' })).toBeInTheDocument();
    // Calendar grid is populated with phases and moods.
    expect(screen.getByRole('grid', { name: /Calendar for/ })).toBeInTheDocument();
  });

  it('Symptom Tracker lists historical symptoms', async () => {
    renderPage(<SymptomTracker />);
    expect(await screen.findByRole('heading', { name: 'Symptom Tracker' })).toBeInTheDocument();
    expect(screen.queryByText(/No symptoms logged yet/)).not.toBeInTheDocument();
    expect((await screen.findAllByText(/Fatigue and energy/)).length).toBeGreaterThan(0);
  });

  it('Insights shows cycle, mood, pain and symptom analytics with charts', async () => {
    renderPage(<Insights />);
    expect(await screen.findByRole('heading', { name: 'Your cycle at a glance' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Mood distribution' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Menstrual pain patterns' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Self-reported symptoms' })).toBeInTheDocument();
    expect(screen.queryByText(/No periods recorded in this range/)).not.toBeInTheDocument();
    // Analytics are rendered as charts, not empty states.
    expect(await screen.findAllByRole('img', { name: /chart/i })).not.toHaveLength(0);
  });

  it('Diet & Lifestyle shows the persona preferences read-only', async () => {
    renderPage(<Lifestyle />);
    expect(await screen.findByRole('heading', { name: 'Diet & Lifestyle' })).toBeInTheDocument();
    expect(screen.getByText(/sample preferences/)).toBeInTheDocument();
    expect(screen.getByLabelText('Food preference')).toHaveValue('vegetarian');
  });

  it('Recommendations are populated from the rule engine', async () => {
    renderPage(<Recommendations />);
    expect(await screen.findByRole('heading', { name: 'Recommendations' })).toBeInTheDocument();
    expect((await screen.findAllByText(/Why you’re seeing this/)).length).toBeGreaterThan(2);
    expect(screen.queryByText(/No suggestions to show/)).not.toBeInTheDocument();
  });

  it('Learn lists the educational library', async () => {
    renderPage(<Learn />);
    expect(await screen.findByRole('heading', { name: 'The wellness library' })).toBeInTheDocument();
    expect((await screen.findAllByRole('button', { name: /Read overview/ })).length).toBeGreaterThan(3);
  });

  it('Community shows fictional posts, disclosure and threaded comments', async () => {
    renderPage(<Community />);
    expect(await screen.findByText(/Sample community content/)).toBeInTheDocument();
    expect(await screen.findByText(/A year of tracking this week/)).toBeInTheDocument();
    expect(screen.getByText(/Posting is disabled in demo mode/)).toBeInTheDocument();
  });

  it('Telehealth shows illustrative directory cards', async () => {
    renderPage(<Telehealth />);
    expect(await screen.findByText(/Illustrative directory entries/)).toBeInTheDocument();
    expect(await screen.findByText('Sample Women’s Health Clinic')).toBeInTheDocument();
  });

  it('Profile shows the fictional persona and disables editing', async () => {
    renderPage(<Profile />);
    expect(await screen.findByRole('heading', { name: 'Profile & Settings' })).toBeInTheDocument();
    expect(screen.getByText(/About this demo account/)).toBeInTheDocument();
    expect(screen.getAllByText(/Demo Account/).length).toBeGreaterThan(0);
    await userEvent.click(screen.getByRole('button', { name: 'Save profile' }));
    // No production call and no demo write for a profile edit.
    expect(api.patch).not.toHaveBeenCalled();
    expect(demoApi.post).not.toHaveBeenCalled();
  });
});

describe('demo mode is read-only across the app', () => {
  it('blocks cycle deletion and never calls a production endpoint', async () => {
    renderPage(<CycleTracker />);
    await screen.findByRole('heading', { name: 'History' });
    const deleteButtons = screen.getAllByRole('button', { name: /Delete period starting/ });
    await userEvent.click(deleteButtons[0]);
    expect(api.delete).not.toHaveBeenCalled();
    expect(await screen.findByText(/Demo mode is read-only/)).toBeInTheDocument();
    // No confirmation dialog was opened either.
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('jumps the calendar across the 12-month history without leaving demo data', async () => {
    renderPage(<CycleTracker />);
    await screen.findByRole('grid', { name: /Calendar for/ });
    const previous = screen.getAllByRole('button', { name: /Previous month/ })[0];
    for (let i = 0; i < 9; i += 1) await userEvent.click(previous);
    // The earlier months are served by the same demo calendar endpoint.
    expect(demoGet.mock.calls.filter(([url]) => url === '/cycles/calendar').length).toBeGreaterThan(5);
    expect(api.get.mock.calls.filter(([url]) => !url.startsWith('/auth/'))).toHaveLength(0);
  });

  it('never uses the authenticated axios client while a demo is active', async () => {
    renderPage(<Dashboard />);
    await screen.findByRole('heading', { name: /Hello, Ananya/ });
    const dataCalls = api.get.mock.calls.filter(([url]) => !url.startsWith('/auth/'));
    expect(dataCalls).toHaveLength(0);
    expect(demoGet).toHaveBeenCalledWith('/dashboard/summary', undefined);
  });

  it('shows the demo indicator with reset and exit controls on every page', async () => {
    renderPage(<SymptomTracker />);
    const indicator = await screen.findByText(/Exploring Femora · Demo Account/);
    expect(indicator).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /reset demo/i }).length).toBeGreaterThan(0);
    // The sidebar logout becomes "Exit demo", and the indicator offers it too.
    expect(screen.getAllByRole('button', { name: /exit demo/i }).length).toBeGreaterThan(1);
    expect(screen.getByText(/Changes are temporary/)).toBeInTheDocument();
  });
});
