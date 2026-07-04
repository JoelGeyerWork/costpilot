'use client';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, Users, Activity, Building2, TrendingUp, ShieldCheck } from 'lucide-react';
import type { ClerkAggregatedData } from '@/lib/clerk-billing';

interface Props { data: ClerkAggregatedData | null; loading: boolean; error: string | null; }

export function ClerkDetailView({ data, loading, error }: Props) {
  if (loading) return <LoadingSkeleton />;
  if (error)   return <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertDescription>{error}</AlertDescription></Alert>;
  if (!data)   return null;

  const activityRate = data.totalUsers > 0
    ? Math.round((data.activeUsers / data.totalUsers) * 100) : 0;

  return (
    <div className="space-y-8">

      {/* Summary stats */}
      <Section title="Overview" icon={Users}>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard icon={Users}      label="Total users"   value={data.totalUsers.toLocaleString()} />
          <StatCard icon={Activity}   label="Active (30d)"  value={data.activeUsers.toLocaleString()} />
          <StatCard icon={Building2}  label="Organizations" value={data.organizationCount.toLocaleString()} />
          <StatCard icon={TrendingUp} label="Activity rate" value={`${activityRate}%`} />
        </div>
      </Section>

      {/* Activity breakdown */}
      <Section title="Activity breakdown">
        <ProgressRow label="Active (30d)"  value={data.activeUsers}                        total={data.totalUsers} color="bg-green-500" />
        <ProgressRow label="Inactive"       value={data.totalUsers - data.activeUsers}      total={data.totalUsers} color="bg-muted-foreground/40" />
      </Section>

      {/* Organizations list */}
      {data.organizations.length > 0 && (
        <Section title={`Organizations (${data.organizationCount})`} icon={Building2}>
          <div className="rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Name</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Slug</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Members</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Capacity</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Created</th>
                </tr>
              </thead>
              <tbody>
                {data.organizations.map((org) => {
                  const pct = org.maxAllowedMemberships > 0
                    ? Math.round((org.membersCount / org.maxAllowedMemberships) * 100) : 0;
                  return (
                    <tr key={org.id} className="border-t">
                      <td className="px-4 py-2.5 font-medium">{org.name}</td>
                      <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">{org.slug}</td>
                      <td className="px-4 py-2.5">{org.membersCount}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-16 rounded-full bg-muted overflow-hidden">
                            <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="text-xs text-muted-foreground">{org.membersCount}/{org.maxAllowedMemberships}</span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{new Date(org.createdAt).toLocaleDateString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      {/* Recent users */}
      {data.recentUsers.length > 0 && (
        <Section title="Recently joined users" icon={Users}>
          <div className="rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">User</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Email</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Joined</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Last sign in</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">2FA</th>
                </tr>
              </thead>
              <tbody>
                {data.recentUsers.map((u) => {
                  const name = [u.firstName, u.lastName].filter(Boolean).join(' ') || '—';
                  const email = u.emailAddresses[0]?.emailAddress ?? '—';
                  return (
                    <tr key={u.id} className="border-t">
                      <td className="px-4 py-2.5 font-medium">{name}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{email}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{new Date(u.createdAt).toLocaleDateString()}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">
                        {u.lastSignInAt ? new Date(u.lastSignInAt).toLocaleDateString() : 'Never'}
                      </td>
                      <td className="px-4 py-2.5">
                        {u.twoFactorEnabled
                          ? <ShieldCheck className="h-3.5 w-3.5 text-green-500" />
                          : <span className="text-xs text-muted-foreground">—</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Section>
      )}
    </div>
  );
}

function ProgressRow({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{value.toLocaleString()} <span className="text-muted-foreground font-normal">({Math.round(pct)}%)</span></span>
      </div>
      <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value }: { icon: typeof Users; label: string; value: string }) {
  return (
    <div className="rounded-lg border p-4 space-y-1">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Icon className="h-3 w-3" />{label}</div>
      <p className="text-2xl font-bold">{value}</p>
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
      <div className="grid grid-cols-4 gap-4">{[1,2,3,4].map((i) => <Skeleton key={i} className="h-20" />)}</div>
      {[1,2,3].map((i) => <div key={i} className="space-y-3"><Skeleton className="h-4 w-40" />{[1,2,3].map((j) => <Skeleton key={j} className="h-10 w-full" />)}</div>)}
    </div>
  );
}
