import { Link } from 'react-router-dom';
import { Notice, PageHeader } from '../components/common/ui';

function Page({ title, intro, children }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <PageHeader title={title} description={intro} />
      <div className="mt-8 space-y-6 text-ink-soft [&_h2]:font-display [&_h2]:text-2xl [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc">{children}</div>
    </div>
  );
}

export function About() {
  return (
    <Page title="About Femora" intro="A student-built, open project that brings self-tracking, reliable education and peer support together.">
      <p>
        Polycystic ovary syndrome (PCOS) is a common hormonal condition. Prevalence estimates differ between populations and depend on the diagnostic criteria used, and people experience it in very different ways. Many people piece together tracking apps, web searches and forum threads on their own.
      </p>
      <p>Femora puts the useful parts in one place — while being clear about what it is not.</p>
      <h2>What it is</h2>
      <ul>
        <li>A private place to log periods and self-reported symptoms and view your own history.</li>
        <li>General wellness suggestions chosen by transparent rules, each with the reason it appears.</li>
        <li>An education library that links to organisations such as the WHO and the NHS.</li>
        <li>A moderated, text-based peer-support community.</li>
        <li>A directory of external telehealth services (shown only when verified providers have been configured).</li>
      </ul>
      <h2>What it is not</h2>
      <ul>
        <li>It does not diagnose PCOS or any other condition.</li>
        <li>It does not prescribe treatment, diets, supplements or medication.</li>
        <li>It does not predict ovulation or fertility.</li>
      </ul>
    </Page>
  );
}

export function Features() {
  const rows = [
    ['Cycle Tracker', 'Add, edit and delete periods; calendar view; cycle length is calculated only from your recorded start dates; any upcoming-date estimate is clearly labelled as an estimate.'],
    ['Symptom Tracker', 'Log ten categories (or your own) on a 1–5 self-reported scale with optional sleep and stress context; filter and review history.'],
    ['Insights & Trends', 'Charts built only from your records, with empty states instead of invented numbers.'],
    ['Diet & Lifestyle', 'Tell us your preferences, allergies and goals; we match them to a curated list and explain every suggestion.'],
    ['Learn', 'Searchable resources with source attribution, review dates and bookmarks.'],
    ['Community', 'Text posts, comments and reactions with community guidelines, reporting and moderator review.'],
    ['Telehealth', 'Links to verified external services. Booking happens on the provider’s site — nothing is simulated.'],
    ['Privacy controls', 'Edit your profile, change your password, and delete your account and all of its data.'],
  ];
  return (
    <Page title="Features" intro="Everything below works end to end in this version.">
      <div className="grid gap-3">
        {rows.map(([t, d]) => (
          <div key={t} className="card">
            <h2 className="!font-sans !text-base font-medium text-ink">{t}</h2>
            <p className="mt-1 text-sm">{d}</p>
          </div>
        ))}
      </div>
      <Link to="/register" className="btn-primary">Get started</Link>
    </Page>
  );
}

export function Privacy() {
  return (
    <Page title="Privacy policy & health disclaimer" intro="Plain-language summary. Version 2026-10.">
      <Notice tone="warn" title="Health disclaimer">
        Femora is for information, education and self-management only. It does not provide medical advice, diagnosis or treatment, and it is not a substitute for a qualified healthcare professional. If you are worried about your health or think you may need urgent care, contact a healthcare professional or your local emergency services.
      </Notice>
      <h2>Information we collect</h2>
      <ul>
        <li>Account details: display name, email, hashed password, and optionally a date of birth.</li>
        <li>Health-related records you choose to enter: periods, symptoms and notes, wellness preferences (diet, allergies, activity, sleep, goals).</li>
        <li>Community content you post, using the display name or pseudonym you choose.</li>
        <li>Records of your consent to this policy and the terms.</li>
      </ul>
      <p>We do not ask for a PCOS diagnosis. We do not sell your data and do not send health records to external AI services.</p>
      <h2>How it is protected</h2>
      <ul>
        <li>Passwords are hashed (bcrypt). Sessions use HTTP-only cookies with short-lived access tokens.</li>
        <li>Your cycle, symptom and preference records are only available to your own signed-in account.</li>
        <li>Community posts never show your email or health records. Other members see only your chosen display name.</li>
      </ul>
      <h2>Your choices</h2>
      <ul>
        <li>Edit or delete any record at any time.</li>
        <li>Delete your account from Profile &amp; Settings; your records, posts, comments, reactions, bookmarks and saved items are permanently removed.</li>
      </ul>
      <h2>Estimates and community content</h2>
      <p>
        Any estimated dates are rough calculations from your own entries, can be inaccurate, and do not indicate ovulation, fertility or a medical condition. Community posts are personal experiences and may be inaccurate.
      </p>
      <h2>Legal scope</h2>
      <p>
        Security measures reduce risk but do not by themselves establish compliance with every health-data privacy law or medical-device regulation that may apply in your region. Operators deploying this software must obtain their own legal review.
      </p>
      <h2>External services</h2>
      <p>Telehealth providers and educational sources are run by third parties with their own policies. Links leave this site.</p>
    </Page>
  );
}
