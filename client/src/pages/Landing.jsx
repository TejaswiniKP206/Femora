import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Activity, BookOpen, CalendarDays, Sparkles, Stethoscope, Users } from 'lucide-react';
import { Botanical, Notice } from '../components/common/ui';
import { useDemo } from '../context/DemoContext';

const highlights = [
  [CalendarDays, 'Cycle tracking', 'Record periods, see your own cycle lengths and history in a calendar.'],
  [Activity, 'Symptom log', 'Note self-reported symptoms and see how they change over time.'],
  [Sparkles, 'Explained suggestions', 'General wellness ideas from transparent rules — with the reason shown.'],
  [BookOpen, 'Trusted education', 'Summaries linked to WHO and NHS pages, with review dates.'],
  [Users, 'Peer support', 'A moderated, text-only community where you can use a pseudonym.'],
  [Stethoscope, 'Telehealth links', 'Reach external care services — honestly labelled, never simulated.'],
];

export default function Landing() {
  const demo = useDemo();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const explore = async () => {
    setBusy(true);
    try {
      await demo.startDemo();
      navigate('/app');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className="relative isolate mx-auto max-w-6xl overflow-hidden px-5 py-16 sm:py-24">
        <Botanical className="absolute -right-14 top-7 -z-10 w-72 opacity-30 lg:right-0 lg:top-0 lg:w-[30rem] lg:opacity-100" />
        <div className="max-w-2xl lg:max-w-[56%]">
          <p className="chip mb-4">Self-management & community support</p>
          <h1 className="font-display text-4xl leading-tight sm:text-6xl">A calmer way to keep track of PCOS-related health.</h1>
          <p className="mt-5 text-lg text-ink-soft">
            Log your cycles and symptoms, understand your own patterns, learn from reliable sources, and connect with others — in one private place.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/register" className="btn-primary px-6 py-3">Create a free account</Link>
            <Link to="/features" className="btn-secondary px-6 py-3">See features</Link>
            <button type="button" className="btn-demo px-6 py-3" onClick={explore} disabled={busy}>
              <Compass size={16} aria-hidden /> {busy ? 'Preparing…' : 'Explore Demo'}
            </button>
          </div>
          <p className="mt-4 text-xs text-ink-muted">
            You don’t need a PCOS diagnosis to use Femora. The demo opens a fictional 12-month sample account — no sign-up
            required.
          </p>
        </div>
      </section>

      <section className="border-y border-line bg-cream">
        <div className="mx-auto grid max-w-6xl gap-4 px-4 py-14 sm:grid-cols-2 lg:grid-cols-3">
          {highlights.map(([Icon, title, text]) => (
            <div key={title} className="rounded-2xl border border-line bg-surface p-5">
              <div className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-lavender-100 text-lavender-600">
                <Icon size={20} aria-hidden />
              </div>
              <h2 className="font-display text-xl">{title}</h2>
              <p className="mt-1 text-sm text-ink-soft">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14">
        <Notice tone="info" title="Important">
          Femora does not diagnose PCOS, prescribe treatment or replace your healthcare team. Cycle estimates can be wrong, and community posts are personal experiences, not medical advice.
          {' '}
          <Link to="/privacy" className="font-medium underline">Read the privacy policy and disclaimer</Link>.
        </Notice>
      </section>
    </>
  );
}
