import { Link } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch';
import { Spinner, ErrorState, Notice, PageHeader } from '../components/common/ui';
import ResourceCard from '../components/common/ResourceCard';

export default function PublicResources() {
  const { data, loading, error, reload } = useFetch('/resources', { limit: 6 });
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <PageHeader illustrated eyebrow="From the wellness library" title="Educational resources" description="A preview of our library. Each item summarises and links to an authoritative source. Create a free account to search the full library and save bookmarks." />
      <div className="mt-6"><Notice>Educational content only — not medical advice. Always check the linked source and speak with a healthcare professional about your own situation.</Notice></div>
      <div className="mt-8">
        {loading && <Spinner />}
        {error && <ErrorState message={error} onRetry={reload} />}
        {data && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.resources.map((r) => <ResourceCard key={r.id} resource={r} />)}
          </div>
        )}
        {data && !data.resources.length && <p className="text-sm text-ink-soft">No resources have been added yet.</p>}
      </div>
      <div className="mt-8"><Link to="/register" className="btn-primary">Create an account to see more</Link></div>
    </div>
  );
}
