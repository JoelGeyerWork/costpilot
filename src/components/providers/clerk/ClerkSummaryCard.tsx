'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Users, UserCheck, Building2, TrendingUp, AlertCircle, ExternalLink } from 'lucide-react';
import { ProviderLogo } from '@/components/shared/ProviderLogo';
import type { ClerkAggregatedData } from '@/lib/clerk-billing';

interface ClerkSummaryCardProps {
  data: ClerkAggregatedData | null;
  loading: boolean;
  error: string | null;
}

export function ClerkSummaryCard({ data, loading, error }: ClerkSummaryCardProps) {
  const totalUsers   = data?.totalUsers        ?? 0;
  const activeUsers  = data?.activeUsers        ?? 0;
  const orgCount     = data?.organizationCount  ?? 0;
  const activityRate = totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <ProviderLogo provider="clerk" size="sm" />
          <CardTitle className="text-base font-semibold">Clerk</CardTitle>
          <a href="https://dashboard.clerk.com" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground transition-colors">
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
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Stat icon={Users}     label="Total Users"   value={totalUsers.toLocaleString()} />
            <Stat icon={UserCheck} label="Active (30d)"  value={activeUsers.toLocaleString()} />
            <Stat icon={Building2} label="Organizations" value={orgCount > 0 ? orgCount.toLocaleString() : '—'} />
            <Stat icon={TrendingUp} label="Activity Rate" value={totalUsers > 0 ? `${activityRate}%` : '—'} sub="30-day MAU" />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Stat({ icon: Icon, label, value, sub }: { icon: typeof Users; label: string; value: string; sub?: string }) {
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
