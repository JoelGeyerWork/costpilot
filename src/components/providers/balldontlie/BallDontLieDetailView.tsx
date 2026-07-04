'use client';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, DollarSign, Activity, Trophy, Zap } from 'lucide-react';
import type { BDLAggregatedData, BDLTier } from '@/lib/balldontlie';

interface Props { data: BDLAggregatedData | null; loading: boolean; error: string | null; }

const TIER_STYLE: Record<BDLTier, { bar: string; badge: string }> = {
  FREE:     { bar: 'bg-muted-foreground/40', badge: 'secondary' },
  ALL_STAR: { bar: 'bg-blue-500',            badge: 'default'   },
  GOAT:     { bar: 'bg-orange-500',          badge: 'default'   },
};

const TIER_FEATURES: Record<BDLTier, string[]> = {
  FREE:     ['Teams', 'Players', 'Games'],
  ALL_STAR: ['Teams', 'Players', 'Games', 'Player stats', 'Active players', 'Injury reports'],
  GOAT:     ['Teams', 'Players', 'Games', 'Player stats', 'Active players', 'Injury reports',
             'Season averages', 'Advanced stats', 'Standings', 'Box scores', 'Betting odds', 'Contracts'],
};

export function BallDontLieDetailView({ data, loading, error }: Props) {
  if (loading) return <LoadingSkeleton />;
  if (error)   return <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertDescription>{error}</AlertDescription></Alert>;
  if (!data)   return null;

  const style = TIER_STYLE[data.tier];

  return (
    <div className="space-y-8">

      {/* Subscription */}
      <Section title="Subscription" icon={DollarSign}>
        <div className="grid grid-cols-3 gap-4">
          <StatCard label="Plan"         value={data.tierInfo.label} />
          <StatCard label="Monthly cost" value={data.tierInfo.monthlyCostCents === 0 ? 'Free' : `$${(data.tierInfo.monthlyCostCents / 100).toFixed(2)}`} />
          <StatCard label="Rate limit"   value={`${data.tierInfo.requestsPerMin} req/min`} />
        </div>

        {/* Tier comparison */}
        <div className="rounded-lg border overflow-hidden mt-4">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Tier</th>
                <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Price / mo</th>
                <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Rate limit</th>
                <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground"></th>
              </tr>
            </thead>
            <tbody>
              {(['FREE', 'ALL_STAR', 'GOAT'] as BDLTier[]).map((tier) => (
                <tr key={tier} className="border-t">
                  <td className="px-4 py-2.5 font-medium">
                    {tier === 'FREE' ? 'Free' : tier === 'ALL_STAR' ? 'All-Star' : 'GOAT'}
                  </td>
                  <td className="px-4 py-2.5">
                    {tier === 'FREE' ? '$0' : tier === 'ALL_STAR' ? '$9.99' : '$39.99'}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground">
                    {tier === 'FREE' ? '5 req/min' : tier === 'ALL_STAR' ? '60 req/min' : '600 req/min'}
                  </td>
                  <td className="px-4 py-2.5">
                    {data.tier === tier && (
                      <Badge variant="secondary" className="text-xs py-0">Your plan</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {/* Tier features */}
      <Section title="Plan features" icon={Zap}>
        <div className="flex flex-wrap gap-2">
          {TIER_FEATURES[data.tier].map((f) => (
            <Badge key={f} variant="secondary" className="text-xs">{f}</Badge>
          ))}
        </div>
        <div className="mt-3">
          <div className="flex justify-between text-xs text-muted-foreground mb-1">
            <span>Tier level</span>
            <span>{data.tierInfo.label}</span>
          </div>
          <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
            <div
              className={`h-full rounded-full ${style.bar}`}
              style={{ width: data.tier === 'FREE' ? '20%' : data.tier === 'ALL_STAR' ? '55%' : '100%' }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
            <span>Free</span><span>All-Star</span><span>GOAT</span>
          </div>
        </div>
      </Section>

      {/* Recent games */}
      {data.recentGames.length > 0 && (
        <Section title={`Recent games (${data.recentGames.length})`} icon={Activity}>
          <div className="rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Date</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Home</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Away</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Score</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.recentGames.map((g) => (
                  <tr key={g.id} className="border-t">
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">{new Date(g.date).toLocaleDateString()}</td>
                    <td className="px-4 py-2.5 font-medium">{g.home_team.abbreviation}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">{g.visitor_team.abbreviation}</td>
                    <td className="px-4 py-2.5 font-mono text-xs">
                      {g.home_team_score} – {g.visitor_team_score}
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge variant="secondary" className="text-xs py-0">{g.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      {/* Standings — GOAT only */}
      {data.standings.length > 0 && (
        <Section title="2024–25 Standings" icon={Trophy}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {(['East', 'West'] as const).map((conf) => {
              const rows = data.standings.filter((s) => s.team.conference === conf);
              return (
                <div key={conf} className="rounded-lg border overflow-hidden">
                  <div className="px-4 py-2 bg-muted/50 text-xs font-semibold text-muted-foreground">{conf}ern Conference</div>
                  <table className="w-full text-sm">
                    <tbody>
                      {rows.map((s) => (
                        <tr key={s.team.abbreviation} className="border-t">
                          <td className="px-4 py-2 w-6 text-xs text-muted-foreground tabular-nums">{s.conference_rank}</td>
                          <td className="px-4 py-2 font-medium">{s.team.abbreviation}</td>
                          <td className="px-4 py-2 text-xs tabular-nums">{s.wins}–{s.losses}</td>
                          <td className="px-4 py-2 text-xs text-muted-foreground">{(s.win_pct * 100).toFixed(1)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>
        </Section>
      )}

      {/* Player injuries — ALL_STAR+ */}
      {data.injuries.length > 0 && (
        <Section title={`Player injuries (${data.injuries.length})`}>
          <div className="rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Player</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Team</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Status</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Return</th>
                </tr>
              </thead>
              <tbody>
                {data.injuries.map((inj, i) => (
                  <tr key={i} className="border-t">
                    <td className="px-4 py-2.5 font-medium">{inj.player.first_name} {inj.player.last_name}</td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">{inj.team.abbreviation}</td>
                    <td className="px-4 py-2.5 text-xs">{inj.description}</td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">
                      {inj.return_date ? new Date(inj.return_date).toLocaleDateString() : 'TBD'}
                    </td>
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
      <p className="text-xl font-bold">{value}</p>
    </div>
  );
}

function Section({ title, icon: Icon, children }: { title: string; icon?: React.ElementType; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wide flex items-center gap-2">
        {Icon && <Icon className="h-3.5 w-3.5" />}{title}
      </h3>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-3 gap-4">{[1,2,3].map((i) => <Skeleton key={i} className="h-20" />)}</div>
      {[1,2,3].map((i) => <div key={i} className="space-y-3"><Skeleton className="h-4 w-40" />{[1,2,3,4,5].map((j) => <Skeleton key={j} className="h-8 w-full" />)}</div>)}
    </div>
  );
}
