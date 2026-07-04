'use client';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { AlertCircle } from 'lucide-react';
import type { MapboxAggregatedData } from '@/lib/mapbox';

interface Props { data: MapboxAggregatedData | null; loading: boolean; error: string | null; }

function fmtNum(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000)     return `${(n / 1_000).toFixed(1)}k`;
  return n.toLocaleString();
}

function fmtBytes(b: number) {
  if (b >= 1e9) return `${(b / 1e9).toFixed(2)} GB`;
  if (b >= 1e6) return `${(b / 1e6).toFixed(1)} MB`;
  if (b >= 1e3) return `${(b / 1e3).toFixed(0)} KB`;
  return `${b} B`;
}

export function MapboxDetailView({ data, loading, error }: Props) {
  if (loading) return <LoadingSkeleton />;
  if (error)   return <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertDescription>{error}</AlertDescription></Alert>;
  if (!data)   return null;

  const maxRequests = data.tilesetActivity[0]?.request_count ?? 1;
  const totalStyleSize = data.styles.reduce((s, st) => s + st.billableUploadSize, 0);
  const totalDatasetSize = data.datasets.reduce((s, d) => s + d.size, 0);
  const totalFeatures = data.datasets.reduce((s, d) => s + d.features, 0);

  return (
    <div className="space-y-8">

      <Section title="Account overview">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard label="Username"            value={data.username} />
          <StatCard label="Tile requests (30d)" value={fmtNum(data.totalRequests30d)} />
          <StatCard label="Styles"              value={`${data.styleCount}${totalStyleSize > 0 ? ` · ${fmtBytes(totalStyleSize)}` : ''}`} />
          <StatCard label="Datasets"            value={`${data.datasetCount}${totalDatasetSize > 0 ? ` · ${fmtBytes(totalDatasetSize)}` : ''}`} />
        </div>
      </Section>

      {data.tilesetActivity.length > 0 && (
        <Section title={`Tileset activity — last 30 days (${data.tilesetActivity.length} tilesets)`}>
          <div className="space-y-2">
            {data.tilesetActivity.map((t) => (
              <div key={t.id} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="font-mono text-xs truncate max-w-[65%]">{t.id}</span>
                  <span className="font-semibold tabular-nums">{fmtNum(t.request_count)}</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${(t.request_count / maxRequests) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      {data.styles.length > 0 && (
        <Section title={`Styles (${data.styles.length})`}>
          <div className="rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Name</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">ID</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Visibility</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Upload size</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Modified</th>
                </tr>
              </thead>
              <tbody>
                {data.styles.map((s) => (
                  <tr key={s.id} className="border-t">
                    <td className="px-4 py-2.5 font-medium">{s.name}</td>
                    <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">{s.id}</td>
                    <td className="px-4 py-2.5">
                      <Badge variant={s.visibility === 'public' ? 'default' : 'secondary'} className="text-xs py-0">
                        {s.visibility}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 text-xs">{s.billableUploadSize > 0 ? fmtBytes(s.billableUploadSize) : '—'}</td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">{s.modified ? new Date(s.modified).toLocaleDateString() : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      {data.datasets.length > 0 && (
        <Section title={`Datasets (${data.datasets.length}) · ${fmtNum(totalFeatures)} features · ${fmtBytes(totalDatasetSize)} total`}>
          <div className="rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Name</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Features</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Size</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Modified</th>
                </tr>
              </thead>
              <tbody>
                {data.datasets.map((d) => (
                  <tr key={d.id} className="border-t">
                    <td className="px-4 py-2.5">
                      <p className="font-medium">{d.name}</p>
                      {d.description && <p className="text-xs text-muted-foreground">{d.description}</p>}
                    </td>
                    <td className="px-4 py-2.5 tabular-nums">{fmtNum(d.features)}</td>
                    <td className="px-4 py-2.5 text-xs">{fmtBytes(d.size)}</td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">{d.modified ? new Date(d.modified).toLocaleDateString() : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-4 space-y-1">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-lg font-bold truncate">{value}</p>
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
      <div className="grid grid-cols-4 gap-4">{[1,2,3,4].map((i) => <Skeleton key={i} className="h-20" />)}</div>
      {[1,2,3].map((i) => <div key={i} className="space-y-3"><Skeleton className="h-4 w-40" />{[1,2,3,4,5].map((j) => <Skeleton key={j} className="h-8 w-full" />)}</div>)}
    </div>
  );
}
