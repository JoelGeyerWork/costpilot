'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Server, DollarSign, Building2, AlertCircle, Circle, ExternalLink } from 'lucide-react';
import { ProviderLogo } from '@/components/shared/ProviderLogo';
import type { AtlasAggregatedData } from '@/lib/mongodb-atlas';

const STATE_COLORS: Record<string, string> = {
  IDLE:        'text-green-600',
  CREATING:    'text-yellow-600',
  UPDATING:    'text-yellow-600',
  DELETING:    'text-red-600',
  DELETED:     'text-red-400',
  REPAIRING:   'text-orange-600',
  PAUSED:      'text-muted-foreground',
};

interface AtlasSummaryCardProps {
  data: AtlasAggregatedData | null;
  loading: boolean;
  error: string | null;
}

export function AtlasSummaryCard({ data, loading, error }: AtlasSummaryCardProps) {
  const latestInvoice  = data?.invoices?.[0];
  const clusterCount   = data?.clusters?.length ?? 0;
  const projectCount   = data?.projects?.length ?? 0;
  const activeCount    = data?.clusters?.filter((c) => c.stateName === 'IDLE').length ?? 0;

  const href = data?.orgs?.[0]?.id
    ? `https://cloud.mongodb.com/v2/${data.orgs[0].id}#/overview`
    : 'https://cloud.mongodb.com';

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ProviderLogo provider="mongodb-atlas" size="sm" />
            <CardTitle className="text-base font-semibold">MongoDB Atlas</CardTitle>
            <a href={href} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground transition-colors">
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
          {data?.orgs?.[0] && (
            <Badge variant="secondary" className="text-xs">{data.orgs[0].name}</Badge>
          )}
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
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Stat icon={Building2} label="Projects"  value={String(projectCount)} />
            <Stat icon={Server}    label="Clusters"  value={`${activeCount} / ${clusterCount}`} sub="active" />
            <Stat
              icon={DollarSign}
              label="Last Invoice"
              value={latestInvoice ? `$${(latestInvoice.totalCents / 100).toFixed(2)}` : 'N/A'}
              sub={latestInvoice?.statusName?.toLowerCase()}
            />
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Circle className="h-3 w-3" /> Cluster States
              </span>
              {clusterCount === 0 ? (
                <span className="text-lg font-semibold">—</span>
              ) : (
                <div className="flex flex-wrap gap-1 mt-0.5">
                  {data?.clusters?.slice(0, 3).map((c) => (
                    <span
                      key={c.id}
                      className={`text-xs font-medium truncate max-w-[80px] ${STATE_COLORS[c.stateName] ?? 'text-foreground'}`}
                      title={`${c.name}: ${c.stateName}`}
                    >
                      {c.name}
                    </span>
                  ))}
                  {clusterCount > 3 && (
                    <span className="text-xs text-muted-foreground">+{clusterCount - 3}</span>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Stat({ icon: Icon, label, value, sub }: { icon: typeof Server; label: string; value: string; sub?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="h-3 w-3" />{label}
      </div>
      <span className="text-lg font-semibold leading-tight">{value}</span>
      {sub && <span className="text-xs text-muted-foreground capitalize">{sub}</span>}
    </div>
  );
}
