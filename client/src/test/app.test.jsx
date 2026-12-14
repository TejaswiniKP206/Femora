import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

vi.mock('../services/api', async () => {
  const actual = await vi.importActual('../services/api');
  return { ...actual, api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() } };
});

import { api, getErrorMessage, getFieldErrors } from '../services/api';
import { AuthProvider } from '../context/AuthContext';
import { DemoProvider } from '../context/DemoContext';
import { ToastProvider } from '../context/ToastContext';
import ProtectedRoute from '../components/common/ProtectedRoute';
import { Login, Register } from '../pages/AuthPages';
import CycleForm from '../components/tracking/CycleForm';
import SymptomForm from '../components/tracking/SymptomForm';
import RecommendationCard from '../components/recommendations/RecommendationCard';
import Dashboard from '../pages/Dashboard';
import { Brand } from '../layouts/PublicLayout';

const ok = (data, meta) => ({ data: { success: true, data, ...(meta && { meta }) } });
const user = { id: '1', displayName: 'Sam', email: 's@example.test', role: 'user', wellness: {} };

function renderAt(path, ui, { signedIn = false } = {}) {
  api.get.mockImplementation(async (url) => {
    if (url === '/auth/me') {
      if (signedIn) return ok({ user });
      const e = new Error('401');
      e.response = { status: 401 };
      throw e;
    }
    throw new Error(`unexpected GET ${url}`);
  });
  api.post.mockImplementation(async (url) => {
    if (url === '/auth/refresh') {
      if (signedIn) return ok({ user });
      const e = new Error('401');
      e.response = { status: 401 };
      throw e;
    }
    return ok({});
  });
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

beforeEach(() => vi.clearAllMocks());

describe('branding', () => {
  it('shows Femora as the home link', () => {
    render(<MemoryRouter><Brand /></MemoryRouter>);
    expect(screen.getByRole('link', { name: 'Femora' })).toHaveAttribute('href', '/');
  });
});

describe('protected routes', () => {
  const tree = (
    <Routes>
      <Route path="/login" element={<div>Login page</div>} />
      <Route path="/app" element={<ProtectedRoute />}>
        <Route index element={<div>Secret dashboard</div>} />
      </Route>
    </Routes>
  );

  it('redirects unauthenticated users to /login', async () => {
    renderAt('/app', tree);
    expect(await screen.findByText('Login page')).toBeInTheDocument();
    expect(screen.queryByText('Secret dashboard')).not.toBeInTheDocument();
  });

  it('renders the page for a signed-in user', async () => {
    renderAt('/app', tree, { signedIn: true });
    expect(await screen.findByText('Secret dashboard')).toBeInTheDocument();
  });
});

describe('authentication forms', () => {
  it('login shows validation errors and does not call the API', async () => {
    renderAt('/login', <Login />);
    await userEvent.click(await screen.findByRole('button', { name: /log in/i }));
    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalledWith('/auth/login', expect.anything());
  });

  it('login shows the server error message on failure', async () => {
    renderAt('/login', <Login />);
    const email = await screen.findByLabelText('Email'); // session check has finished by now
    api.post.mockRejectedValueOnce({ response: { status: 401, data: { error: { message: 'Incorrect email or password.' } } } });
    await userEvent.type(email, 's@example.test');
    await userEvent.type(screen.getByLabelText('Password'), 'whatever-123');
    await userEvent.click(screen.getByRole('button', { name: /log in/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password.');
  });

  it('register validates password rules, confirmation and consent', async () => {
    renderAt('/register', <Register />);
    await userEvent.type(await screen.findByLabelText('Display name'), 'Sam');
    await userEvent.type(screen.getByLabelText('Email'), 'not-an-email');
    await userEvent.type(screen.getByLabelText('Password'), 'short');
    await userEvent.type(screen.getByLabelText('Confirm password'), 'different');
    await userEvent.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Password must be at least 10 characters')).toBeInTheDocument();
    expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
    expect(screen.getByText('You must accept to continue')).toBeInTheDocument();
    expect(screen.queryByLabelText(/diagnos/i)).not.toBeInTheDocument(); // no diagnosis field required
  });
});

describe('tracking forms', () => {
  it('cycle form requires a start date and rejects an end before the start', async () => {
    const onSubmit = vi.fn();
    render(<CycleForm onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole('button', { name: /save period/i }));
    expect(await screen.findByText('Start date is required')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Period start date'), '2025-03-10');
    await userEvent.type(screen.getByLabelText('Period end date'), '2025-03-05');
    await userEvent.click(screen.getByRole('button', { name: /save period/i }));
    expect(await screen.findByText('End date cannot be before the start date')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('cycle form submits clean data when valid', async () => {
    const onSubmit = vi.fn().mockResolvedValue();
    render(<CycleForm onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText('Period start date'), '2025-03-10');
    await userEvent.click(screen.getByRole('button', { name: /save period/i }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ startDate: '2025-03-10', endDate: null })));
  });

  it('symptom form requires a name for "Other" and sends numeric severity', async () => {
    const onSubmit = vi.fn().mockResolvedValue();
    render(<SymptomForm onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole('radio', { name: 'Other' }));
    await userEvent.click(screen.getByRole('button', { name: /save symptom/i }));
    expect(await screen.findByText('Name your symptom when choosing "Other"')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Name this symptom'), 'Headache');
    await userEvent.click(screen.getByRole('radio', { name: /^4\s/ }));
    await userEvent.click(screen.getByRole('button', { name: /save symptom/i }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ category: 'other', customName: 'Headache', severity: 4 })));
  });

  it('shows a friendly message when saving fails', async () => {
    const onSubmit = vi.fn().mockRejectedValue({ response: { status: 409, data: { error: { message: 'These dates overlap a period you have already recorded.' } } } });
    render(<CycleForm onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText('Period start date'), '2025-03-10');
    await userEvent.click(screen.getByRole('button', { name: /save period/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('overlap');
  });
});

function renderDashboard() {
  return render(
    <MemoryRouter initialEntries={['/app']}>
      <ToastProvider>
        <DemoProvider>
          <AuthProvider>
            <Routes>
              <Route path="/app" element={<ProtectedRoute />}>
                <Route index element={<Dashboard />} />
              </Route>
            </Routes>
          </AuthProvider>
        </DemoProvider>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('dashboard', () => {
  it('shows honest empty states for a new user (no fabricated numbers)', async () => {
    api.get.mockImplementation(async (url) => {
      if (url === '/auth/me') return ok({ user });
      if (url === '/dashboard/summary') {
        return ok({
          hasCycleData: false, hasSymptomData: false,
          cycleStats: { recordedPeriods: 0, lastPeriod: null, lastCycleLengthDays: null, variationDays: null, observations: [], estimate: null },
          cycleChart: [], recentSymptoms: [], symptomSummary: [], recentActivity: [], suggestions: [], resources: [],
        });
      }
      throw new Error(url);
    });
    renderDashboard();
    expect(await screen.findByText(/nothing to show yet/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Get to know your cycle' })).toBeInTheDocument();
    expect(screen.getByText('No recent symptoms')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open mood journal' })).toHaveAttribute('href', '/app/cycles?check-in=today');
    await userEvent.click(screen.getByRole('button', { name: 'Calm mood' }));
    expect(screen.getByRole('link', { name: 'Continue check-in' })).toHaveAttribute('href', '/app/cycles?check-in=today');
  });

  it('shows an error state with retry when the API fails', async () => {
    api.get.mockImplementation(async (url) => {
      if (url === '/auth/me') return ok({ user });
      const e = new Error('Network Error');
      e.isAxiosError = true;
      throw e;
    });
    renderDashboard();
    expect(await screen.findByRole('alert')).toHaveTextContent(/unable to reach the server/i);
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
  });
});

describe('recommendation display', () => {
  const rec = {
    id: 'r1', category: 'sleep', title: 'Keep a regular sleep and wake time', description: 'Similar times help.',
    reason: 'You said you find it hard to keep a sleep routine.', saved: false,
    source: { organization: 'NHS', title: 'Sleep', url: 'https://www.nhs.uk/' }, reviewDate: '2026-10-27T00:00:00.000Z',
    disclaimer: 'General educational wellness guidance.',
  };

  it('explains why it is shown, cites the source and offers save/dismiss', async () => {
    const onSave = vi.fn();
    const onDismiss = vi.fn();
    render(<RecommendationCard rec={rec} onSave={onSave} onDismiss={onDismiss} />);
    expect(screen.getByText(/Why you’re seeing this/)).toBeInTheDocument();
    expect(screen.getByText(/hard to keep a sleep routine/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /NHS — Sleep/ })).toHaveAttribute('href', 'https://www.nhs.uk/');
    expect(screen.getByText('General educational wellness guidance.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^Save:/ }));
    await userEvent.click(screen.getByRole('button', { name: /^Dismiss:/ }));
    expect(onSave).toHaveBeenCalledWith(rec);
    expect(onDismiss).toHaveBeenCalledWith(rec);
  });
});

describe('API error handling', () => {
  it('maps network failures, timeouts and server messages to friendly text', () => {
    expect(getErrorMessage({ isAxiosError: true, message: 'Network Error' })).toMatch(/unable to reach the server/i);
    expect(getErrorMessage({ code: 'ECONNABORTED' })).toMatch(/timed out/i);
    expect(getErrorMessage({ response: { data: { error: { message: 'Nope.' } } } })).toBe('Nope.');
    expect(getErrorMessage({ response: { data: { error: { details: [{ message: 'A' }, { message: 'B' }] } } } })).toBe('A B');
    expect(getErrorMessage(new Error('boom stack trace'))).toBe('Something went wrong. Please try again.');
  });

  it('extracts field-level validation errors', () => {
    const err = { response: { data: { error: { details: [{ field: 'email', message: 'Bad email' }] } } } };
    expect(getFieldErrors(err)).toEqual({ email: 'Bad email' });
    expect(getFieldErrors({})).toEqual({});
  });
});
