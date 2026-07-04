'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { DETAIL_VIEWS } from '@/components/providers/registry';
import { ProviderLogo, providerLabel } from '@/components/shared/ProviderLogo';
import { toast } from 'sonner';

interface ProviderState {
  data: unknown;
  loading: boolean;
  error: string | null;
}

export default function ProviderDetailPage({
  params,
}: {
  params: Promise<{ id: string; provider: string }>;
}) {
  const { id, provider } = use(params);
  const router = useRouter();

  const [state, setState] = useState<ProviderState>({ data: null, loading: true, error: null });

  useEffect(() => {
    fetch(`/api/projects/${id}/providers/${provider}/data`)
      .then((r) => {
        if (!r.ok) return r.json().then((e) => { throw new Error(e.error || 'Failed'); });
        return r.json();
      })
      .then((json) => setState({ data: json.data, loading: false, error: null }))
      .catch((err) => {
        setState({ data: null, loading: false, error: String(err) });
        toast.error(String(err));
      });
  }, [id, provider]);

  const DetailView = DETAIL_VIEWS[provider];
  const label = providerLabel(provider);

  return (
    <>
      <Header
        title={label}
        description={`Detailed view for this project's ${label} integration`}
      >
        <Button variant="outline" size="sm" onClick={() => router.push(`/projects/${id}`)}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to project
        </Button>
      </Header>

      <div className="p-8">
        <div className="flex items-center gap-3 mb-6">
          <ProviderLogo provider={provider} size="lg" />
          <div>
            <h2 className="text-xl font-semibold">{label}</h2>
            <p className="text-sm text-muted-foreground">
              {state.loading ? 'Loading…' : state.error ? 'Error loading data' : 'Live data'}
            </p>
          </div>
        </div>

        {DetailView ? (
          <DetailView data={state.data} loading={state.loading} error={state.error} />
        ) : (
          <p className="text-muted-foreground text-sm">No detail view available for this provider.</p>
        )}
      </div>
    </>
  );
}
