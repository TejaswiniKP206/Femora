import { ExternalLink, Stethoscope } from 'lucide-react';
import { useFetch } from '../hooks/useFetch';
import { useAuth } from '../context/AuthContext';
import { EmptyState, ErrorState, Notice, PageHeader, Spinner } from '../components/common/ui';
import { formatDay } from '../utils/format';

export default function Telehealth() {
  const { isDemo } = useAuth();
  const { data, loading, error, reload } = useFetch('/telehealth/providers');
  return (
    <>
      <PageHeader eyebrow="Finding professional support" title="Telehealth" description="Links to external healthcare services. Femora does not provide consultations or book appointments itself." />
      {isDemo && (
        <div className="mb-4">
          <Notice title="Illustrative directory entries">
            The provider cards below are sample content for the demo — they are not real or verified services, and their
            links point to public health information rather than a booking page.
          </Notice>
        </div>
      )}
      <div className="mb-6">
        <Notice tone="calm" title="Before you visit a provider">
          Everything on this page is run by independent third parties. Clicking “Book or consult” opens the provider’s own website, where booking, payment, privacy and care are governed by that provider’s terms. No appointment is made until you complete booking there.
        </Notice>
      </div>
      {loading && <Spinner />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && !data.configured && (
        <EmptyState icon={Stethoscope} title="No telehealth providers are configured yet">
          This installation has no verified providers. An administrator can add them once their details and booking links have been checked. In the meantime, a GP or local health service can help you with diagnosis and treatment.
        </EmptyState>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {data?.providers.map((p) => (
          <article key={p.id} className="card">
            <Stethoscope className="mb-3 text-lavender-700" size={23} aria-hidden />
            <span className="chip">External service · verified {formatDay(p.lastVerifiedAt)}</span>
            <h2 className="mt-2 font-display text-xl">{p.name}</h2>
            <p className="text-sm text-ink-faint">{p.specialty}</p>
            <p className="mt-2 text-sm text-ink-soft">{p.description}</p>
            <a className="btn-primary mt-4" href={p.bookingUrl} target="_blank" rel="noopener noreferrer">
              Book or consult on provider’s site <ExternalLink size={14} aria-hidden />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </article>
        ))}
      </div>
    </>
  );
}
