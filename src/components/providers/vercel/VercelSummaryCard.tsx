'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Rocket, Activity, DollarSign, Globe, AlertCircle, ExternalLink } from 'lucide-react';
import { ProviderLogo } from '@/components/shared/ProviderLogo';
import type { VercelAggregatedData } from '@/lib/vercel';

function formatBytes(bytes: number) {
  if (bytes === 0) return '0 B';
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

interface VercelSummaryCardProps {
  data: VercelAggregatedData | null;
  loading: boolean;
  error: string | null;
}

export function VercelSummaryCard({ data, loading, error }: VercelSummaryCardProps) {
  const latestInvoice = data?.billing?.invoices?.[0];
  const bwUsed = data?.usage?.bandwidth?.used ?? 0;
  const readyCount = data?.deployments?.filter((d) => d.state === 'READY').length ?? 0;
  const totalDeployments = data?.deployments?.length ?? 0;
  const projectCount = data?.projects?.length ?? 0;

  const href = data?.user?.username
    ? `https://vercel.com/${data.user.username}`
    : 'https://vercel.com/dashboard';

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ProviderLogo provider="vercel" size="sm" />
            <CardTitle className="text-base font-semibold">Vercel</CardTitle>
            <a href={href} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground transition-colors">
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
          {data?.billing?.plan && (
            <Badge variant="secondary" className="capitalize">{data.billing.plan}</Badge>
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
            <Stat icon={Globe} label="Projects" value={String(projectCount)} />
            <Stat icon={Rocket} label="Deployments" value={`${readyCount} / ${totalDeployments}`} sub="ready" />
            <Stat icon={Activity} label="Bandwidth" value={bwUsed ? formatBytes(bwUsed) : 'N/A'} />
            <Stat
              icon={DollarSign}
              label="Last Invoice"
              value={latestInvoice ? `$${(latestInvoice.amount / 100).toFixed(2)}` : 'N/A'}
              sub={latestInvoice?.state}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Stat({ icon: Icon, label, value, sub }: { icon: typeof Globe; label: string; value: string; sub?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <span className="text-lg font-semibold leading-tight">{value}</span>
      {sub && <span className="text-xs text-muted-foreground capitalize">{sub}</span>}
    </div>
  );
}
