'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Activity, Layers, Palette, Database, ExternalLink, AlertCircle } from 'lucide-react';
import { ProviderLogo } from '@/components/shared/ProviderLogo';
import type { MapboxAggregatedData } from '@/lib/mapbox';

interface MapboxSummaryCardProps {
  data: MapboxAggregatedData | null;
  loading: boolean;
  error: string | null;
}

export function MapboxSummaryCard({ data, loading, error }: MapboxSummaryCardProps) {
  const href = 'https://account.mapbox.com';

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <ProviderLogo provider="mapbox" size="sm" />
          <CardTitle className="text-base font-semibold">Mapbox</CardTitle>
          <a
            href={href}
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
              <Stat
                icon={Activity}
                label="Tile requests (30d)"
                value={data ? fmtNum(data.totalRequests30d) : '—'}
              />
              <Stat
                icon={Layers}
                label="Tilesets"
                value={data ? String(data.tilesetActivity.length) : '—'}
              />
              <Stat
                icon={Palette}
                label="Styles"
                value={data ? String(data.styleCount) : '—'}
              />
              <Stat
                icon={Database}
                label="Datasets"
                value={data ? String(data.datasetCount) : '—'}
              />
            </div>

            {data && data.tilesetActivity.length > 0 && (
              <div className="mt-4 space-y-1">
                <p className="text-xs text-muted-foreground font-medium mb-1.5">Top tilesets by requests</p>
                {data.tilesetActivity.slice(0, 5).map((t) => (
                  <div key={t.id} className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground truncate max-w-[65%] font-mono">
                      {t.id}
                    </span>
                    <span className="font-semibold tabular-nums">
                      {fmtNum(t.request_count)}
                    </span>
                  </div>
                ))}
                {data.tilesetActivity.length > 5 && (
                  <p className="text-xs text-muted-foreground">
                    +{data.tilesetActivity.length - 5} more tilesets
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function fmtNum(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000)     return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

function Stat({ icon: Icon, label, value }: { icon: typeof Activity; label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="h-3 w-3" />{label}
      </div>
      <span className="text-lg font-semibold leading-tight">{value}</span>
    </div>
  );
}
