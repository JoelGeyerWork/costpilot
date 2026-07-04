'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle, DollarSign, Users, Activity, ExternalLink } from 'lucide-react';
import { ProviderLogo } from '@/components/shared/ProviderLogo';
import type { BDLAggregatedData, BDLTier } from '@/lib/balldontlie';

const TIER_COLORS: Record<BDLTier, string> = {
  FREE:     'bg-muted text-muted-foreground',
  ALL_STAR: 'bg-blue-500/10 text-blue-600',
  GOAT:     'bg-orange-500/10 text-orange-600',
};

interface Props { data: BDLAggregatedData | null; loading: boolean; error: string | null; }

export function BallDontLieSummaryCard({ data, loading, error }: Props) {
  const monthlyCost = data ? `$${(data.tierInfo.monthlyCostCents / 100).toFixed(2)}` : '—';
  const lastGame    = data?.recentGames[0];

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ProviderLogo provider="balldontlie" size="sm" />
            <CardTitle className="text-base font-semibold">Ball Don&apos;t Lie</CardTitle>
            <a href="https://app.balldontlie.io" target="_blank" rel="noopener noreferrer"
              className="text-muted-foreground hover:text-foreground transition-colors">
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
          {data && (
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${TIER_COLORS[data.tier]}`}>
              {data.tierInfo.label}
            </span>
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
            <Stat icon={DollarSign} label="Monthly cost" value={monthlyCost} />
            <Stat icon={Activity}   label="Rate limit"   value={data ? `${data.tierInfo.requestsPerMin}/min` : '—'} />
            <Stat icon={Users}      label="Teams"        value={String(data?.teamCount ?? '—')} />
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-muted-foreground">Last game</span>
              {lastGame ? (
                <>
                  <span className="text-sm font-semibold leading-tight truncate">
                    {lastGame.home_team.abbreviation} vs {lastGame.visitor_team.abbreviation}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {lastGame.home_team_score} – {lastGame.visitor_team_score}
                  </span>
                </>
              ) : (
                <span className="text-lg font-semibold">—</span>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Stat({ icon: Icon, label, value }: { icon: typeof DollarSign; label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="h-3 w-3" />{label}
      </div>
      <span className="text-lg font-semibold leading-tight">{value}</span>
    </div>
  );
}
