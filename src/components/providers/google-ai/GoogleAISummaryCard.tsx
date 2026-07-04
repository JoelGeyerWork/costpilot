'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Cpu, Sparkles, Binary, Layers, AlertCircle, ExternalLink } from 'lucide-react';
import { ProviderLogo } from '@/components/shared/ProviderLogo';
import type { GoogleAIAggregatedData } from '@/lib/google-ai';

interface GoogleAISummaryCardProps {
  data: GoogleAIAggregatedData | null;
  loading: boolean;
  error: string | null;
}

export function GoogleAISummaryCard({ data, loading, error }: GoogleAISummaryCardProps) {
  const totalModels      = data?.models.length ?? 0;
  const generativeModels = data?.generativeModels ?? 0;
  const embeddingModels  = data?.embeddingModels ?? 0;
  const otherModels      = totalModels - generativeModels - embeddingModels;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <ProviderLogo provider="google-ai" size="sm" />
          <CardTitle className="text-base font-semibold">Google AI Studio</CardTitle>
          <a
            href="https://aistudio.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert variant="destructive" className="mb-3">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-xs">{error}</AlertDescription>
          </Alert>
        )}

        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-5 w-12" />
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Stat icon={Cpu}      label="Total Models"  value={String(totalModels)} />
              <Stat icon={Sparkles} label="Generative"    value={String(generativeModels)} sub="generateContent" />
              <Stat icon={Binary}   label="Embedding"     value={String(embeddingModels)}  sub="embedContent" />
              <Stat icon={Layers}   label="Other"         value={otherModels > 0 ? String(otherModels) : '—'} />
            </div>

            {data && data.models.length > 0 && (
              <div className="mt-4 space-y-1">
                {data.models
                  .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
                  .slice(0, 4)
                  .map((m) => (
                    <div key={m.name} className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground truncate max-w-[55%]">{m.displayName}</span>
                      <span className="text-muted-foreground tabular-nums">
                        {m.inputTokenLimit?.toLocaleString()} in · {m.outputTokenLimit?.toLocaleString()} out
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function Stat({ icon: Icon, label, value, sub }: { icon: typeof Cpu; label: string; value: string; sub?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="h-3 w-3" />{label}
      </div>
      <span className="text-lg font-semibold leading-tight">{value}</span>
      {sub && <span className="text-xs text-muted-foreground">{sub}</span>}
    </div>
  );
}
