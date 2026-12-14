import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Compass, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDemo } from '../context/DemoContext';
import { Field, ErrorState, PageHeader } from '../components/common/ui';
import { getErrorMessage, getFieldErrors } from '../services/api';

function Shell({ title, subtitle, children }) {
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <PageHeader title={title} description={subtitle} />
      <div className="card mt-6">{children}</div>
    </div>
  );
}

const EMAIL_RULE = {
  required: 'Email is required',
  pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' },
};

export function Login() {
  const { user, login } = useAuth();
  const demo = useDemo();
  const [demoBusy, setDemoBusy] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();

  // A demo visitor sees the sign-in form too: entering a real account clears the demo.
  if (user && !user.isDemo) return <Navigate to="/app" replace />;

  const startDemo = async () => {
    setDemoBusy(true);
    setError('');
    try {
      await demo.startDemo();
      navigate('/app', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to start the demo. Please try again.'));
    } finally {
      setDemoBusy(false);
    }
  };

  const onSubmit = async (values) => {
    setError('');
    try {
      await login(values);
      navigate(location.state?.from || '/app', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to sign in.'));
    }
  };

  return (
    <Shell title="Welcome back" subtitle="Log in to your private wellness journal.">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {error && <ErrorState message={error} />}
        <Field label="Email" htmlFor="email" error={errors.email?.message}>
          <input id="email" type="email" autoComplete="email" className="input" aria-invalid={!!errors.email} {...register('email', EMAIL_RULE)} />
        </Field>
        <Field label="Password" htmlFor="password" error={errors.password?.message}>
          <input id="password" type="password" autoComplete="current-password" className="input" aria-invalid={!!errors.password} {...register('password', { required: 'Password is required' })} />
        </Field>
        <button className="btn-primary w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" size={16} aria-hidden />} Log in
        </button>
      </form>
      <div className="mt-6 border-t border-line pt-5">
        <button type="button" className="btn-demo w-full" onClick={startDemo} disabled={demoBusy}>
          <Compass size={17} aria-hidden /> {demoBusy ? 'Preparing the demo…' : 'Explore Demo'}
        </button>
        <p className="mt-2 text-center text-xs text-ink-soft">
          Curious about Femora? Explore a sample wellness journey without creating an account.
        </p>
        <p className="mt-2 text-center text-[0.7rem] text-ink-muted">
          Demo mode uses a fictional profile and 12 months of sample records. Read-only — nothing is saved.
        </p>
      </div>
      <p className="mt-4 text-center text-sm text-ink-soft">
        New here? <Link to="/register" className="font-medium text-lavender-700 underline">Create an account</Link>
      </p>
    </Shell>
  );
}

export function Register() {
  const { user, register: signUp } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const { register, handleSubmit, watch, setError: setFieldError, formState: { errors, isSubmitting } } = useForm({
    defaultValues: { acceptTerms: false },
  });

  if (user && !user.isDemo) return <Navigate to="/app" replace />;

  const onSubmit = async ({ dateOfBirth, ...values }) => {
    setError('');
    try {
      await signUp({ ...values, ...(dateOfBirth ? { dateOfBirth } : {}) });
      navigate('/app/lifestyle', { replace: true });
    } catch (err) {
      for (const [field, message] of Object.entries(getFieldErrors(err))) setFieldError(field, { message });
      setError(getErrorMessage(err, 'Unable to create your account.'));
    }
  };

  return (
    <Shell title="Create your account" subtitle="We only ask for what we need. No diagnosis required.">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {error && <ErrorState message={error} />}
        <Field label="Display name" htmlFor="displayName" error={errors.displayName?.message} hint="This is what other community members see. A pseudonym is fine.">
          <input id="displayName" autoComplete="nickname" className="input" aria-invalid={!!errors.displayName}
            {...register('displayName', { required: 'Display name is required', minLength: { value: 2, message: 'At least 2 characters' }, maxLength: { value: 40, message: 'At most 40 characters' } })} />
        </Field>
        <Field label="Email" htmlFor="email" error={errors.email?.message}>
          <input id="email" type="email" autoComplete="email" className="input" aria-invalid={!!errors.email} {...register('email', EMAIL_RULE)} />
        </Field>
        <Field label="Password" htmlFor="password" error={errors.password?.message} hint="At least 10 characters, with a letter and a number.">
          <input id="password" type="password" autoComplete="new-password" className="input" aria-invalid={!!errors.password}
            {...register('password', {
              required: 'Password is required',
              minLength: { value: 10, message: 'Password must be at least 10 characters' },
              validate: (v) => (/[A-Za-z]/.test(v) && /\d/.test(v)) || 'Password needs a letter and a number',
            })} />
        </Field>
        <Field label="Confirm password" htmlFor="confirmPassword" error={errors.confirmPassword?.message}>
          <input id="confirmPassword" type="password" autoComplete="new-password" className="input" aria-invalid={!!errors.confirmPassword}
            {...register('confirmPassword', { required: 'Please confirm your password', validate: (v) => v === watch('password') || 'Passwords do not match' })} />
        </Field>
        <Field label="Date of birth (optional)" htmlFor="dateOfBirth" error={errors.dateOfBirth?.message} hint="Optional. You must be 13 or older.">
          <input id="dateOfBirth" type="date" className="input" aria-invalid={!!errors.dateOfBirth} {...register('dateOfBirth')} />
        </Field>
        <div>
          <label className="flex items-start gap-2.5 text-sm">
            <input type="checkbox" className="mt-1 h-4 w-4 accent-lavender-600" aria-invalid={!!errors.acceptTerms}
              {...register('acceptTerms', { validate: (v) => v || 'You must accept to continue' })} />
            <span>
              I have read and accept the <Link to="/privacy" target="_blank" className="font-medium text-lavender-700 underline">privacy policy, health disclaimer and terms of use</Link>.
            </span>
          </label>
          {errors.acceptTerms && <p className="field-error" role="alert">{errors.acceptTerms.message}</p>}
        </div>
        <button className="btn-primary w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" size={16} aria-hidden />} Create account
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-ink-soft">
        Already registered? <Link to="/login" className="font-medium text-lavender-700 underline">Log in</Link>
      </p>
    </Shell>
  );
}
