'use client';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { AlertCircle } from 'lucide-react';
import type { GoogleAIAggregatedData } from '@/lib/google-ai';

interface Props { data: GoogleAIAggregatedData | null; loading: boolean; error: string | null; }

const METHOD_LABEL: Record<string, string> = {
  generateContent:    'Generate',
  embedContent:       'Embed',
  countTokens:        'Tokens',
  streamGenerateContent: 'Stream',
};

export function GoogleAIDetailView({ data, loading, error }: Props) {
  if (loading) return <LoadingSkeleton />;
  if (error)   return <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertDescription>{error}</AlertDescription></Alert>;
  if (!data)   return null;

  const generative = data.models.filter((m) => m.supportedGenerationMethods?.includes('generateContent'));
  const embedding  = data.models.filter((m) => m.supportedGenerationMethods?.includes('embedContent') && !m.supportedGenerationMethods.includes('generateContent'));
  const other      = data.models.filter((m) => !m.supportedGenerationMethods?.includes('generateContent') && !m.supportedGenerationMethods?.includes('embedContent'));

  return (
    <div className="space-y-8">

      {generative.length > 0 && (
        <Section title={`Generative models (${generative.length})`}>
          <ModelTable models={generative} />
        </Section>
      )}

      {embedding.length > 0 && (
        <Section title={`Embedding models (${embedding.length})`}>
          <ModelTable models={embedding} />
        </Section>
      )}

      {other.length > 0 && (
        <Section title={`Other models (${other.length})`}>
          <ModelTable models={other} />
        </Section>
      )}

      <Section title="About this integration">
        <p className="text-sm text-muted-foreground">
          Usage metrics and billing for this API key are only accessible via the Google Cloud
          Console for the associated GCP project. Add a Google Cloud provider to see costs.
        </p>
      </Section>
    </div>
  );
}

function ModelTable({ models }: { models: GoogleAIAggregatedData['models'] }) {
  return (
    <div className="rounded-lg border overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-muted/50">
          <tr>
            <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Model</th>
            <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Input tokens</th>
            <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Output tokens</th>
            <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Capabilities</th>
          </tr>
        </thead>
        <tbody>
          {models.map((m) => (
            <tr key={m.name} className="border-t">
              <td className="px-4 py-2.5">
                <p className="font-medium">{m.displayName}</p>
                <p className="text-xs text-muted-foreground font-mono">{m.name.replace('models/', '')}</p>
              </td>
              <td className="px-4 py-2.5 font-mono text-xs">{m.inputTokenLimit?.toLocaleString() ?? '—'}</td>
              <td className="px-4 py-2.5 font-mono text-xs">{m.outputTokenLimit?.toLocaleString() ?? '—'}</td>
              <td className="px-4 py-2.5">
                <div className="flex flex-wrap gap-1">
                  {(m.supportedGenerationMethods ?? []).map((method) => (
                    <Badge key={method} variant="secondary" className="text-xs py-0">
                      {METHOD_LABEL[method] ?? method}
                    </Badge>
                  ))}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wide">{title}</h3>
      {children}
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-8">
      {[1, 2].map((i) => (
        <div key={i} className="space-y-3">
          <Skeleton className="h-4 w-40" />
          {[1,2,3,4,5].map((j) => <Skeleton key={j} className="h-10 w-full" />)}
        </div>
      ))}
    </div>
  );
}
