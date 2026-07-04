'use client';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, DollarSign, Database, Users } from 'lucide-react';
import type { AtlasAggregatedData } from '@/lib/mongodb-atlas';

interface Props { data: AtlasAggregatedData | null; loading: boolean; error: string | null; }

const STATE_COLOR: Record<string, string> = {
  IDLE:      'bg-green-500',
  CREATING:  'bg-yellow-500',
  UPDATING:  'bg-yellow-500',
  DELETING:  'bg-destructive',
  REPAIRING: 'bg-orange-500',
};

export function AtlasDetailView({ data, loading, error }: Props) {
  if (loading) return <LoadingSkeleton />;
  if (error)   return <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertDescription>{error}</AlertDescription></Alert>;
  if (!data)   return null;

  // Latest invoice line items aggregated by SKU
  const latestInvoice = data.invoices[0];
  const lineItemsBySku = latestInvoice?.lineItems.reduce<Record<string, { total: number; qty: number; cluster?: string }>>((acc, li) => {
    const key = li.sku;
    if (!acc[key]) acc[key] = { total: 0, qty: 0, cluster: li.clusterName };
    acc[key].total += li.totalPriceCents;
    acc[key].qty   += li.quantity;
    return acc;
  }, {}) ?? {};
  const lineItemRows = Object.entries(lineItemsBySku)
    .sort(([, a], [, b]) => b.total - a.total);

  return (
    <div className="space-y-8">

      {/* Latest invoice breakdown */}
      {latestInvoice && (
        <Section title={`Latest invoice — ${new Date(latestInvoice.startDate).toLocaleDateString()} to ${new Date(latestInvoice.endDate).toLocaleDateString()}`} icon={DollarSign}>
          <div className="grid grid-cols-3 gap-4 mb-4">
            <StatCard label="Subtotal"   value={`$${(latestInvoice.subtotalCents / 100).toFixed(2)}`} />
            <StatCard label="Total"      value={`$${(latestInvoice.totalCents / 100).toFixed(2)}`} />
            <StatCard label="Status"     value={latestInvoice.statusName} />
          </div>
          {lineItemRows.length > 0 && (
            <div className="rounded-lg border overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">SKU / Service</th>
                    <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Cluster</th>
                    <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Quantity</th>
                    <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {lineItemRows.map(([sku, { total, qty, cluster }]) => (
                    <tr key={sku} className="border-t">
                      <td className="px-4 py-2.5 font-mono text-xs">{sku}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{cluster ?? '—'}</td>
                      <td className="px-4 py-2.5 text-xs tabular-nums">{qty.toFixed(2)}</td>
                      <td className="px-4 py-2.5 font-medium">${(total / 100).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
      )}

      {/* All invoices */}
      {data.invoices.length > 1 && (
        <Section title={`Invoice history (${data.invoices.length})`} icon={DollarSign}>
          <div className="rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Period</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Subtotal</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Total</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.invoices.map((inv) => (
                  <tr key={inv.id} className="border-t">
                    <td className="px-4 py-2.5 text-xs">{new Date(inv.startDate).toLocaleDateString()} – {new Date(inv.endDate).toLocaleDateString()}</td>
                    <td className="px-4 py-2.5">${(inv.subtotalCents / 100).toFixed(2)}</td>
                    <td className="px-4 py-2.5 font-medium">${(inv.totalCents / 100).toFixed(2)}</td>
                    <td className="px-4 py-2.5"><Badge variant="secondary" className="text-xs py-0">{inv.statusName}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      {/* Clusters */}
      {data.clusters.length > 0 && (
        <Section title={`Clusters (${data.clusters.length})`} icon={Database}>
          <div className="space-y-2">
            {data.clusters.map((c) => (
              <div key={c.id} className="rounded-lg border p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full shrink-0 ${STATE_COLOR[c.stateName] ?? 'bg-muted-foreground'}`} />
                    <span className="font-medium">{c.name}</span>
                    <span className="text-xs text-muted-foreground">v{c.mongoDBVersion}</span>
                    {c.paused && <Badge variant="secondary" className="text-xs py-0">Paused</Badge>}
                  </div>
                  <Badge variant="outline" className="text-xs py-0">{c.providerSettings?.instanceSizeName ?? '—'}</Badge>
                </div>
                <div className="flex gap-4 text-xs text-muted-foreground">
                  <span>{c.providerSettings?.providerName ?? '—'}</span>
                  <span>{c.providerSettings?.regionName ?? '—'}</span>
                  <span>{c.stateName}</span>
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* Database users */}
      {data.databaseUsers.length > 0 && (
        <Section title={`Database users (${data.databaseUsers.length})`} icon={Users}>
          <div className="rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Username</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Auth DB</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Roles</th>
                </tr>
              </thead>
              <tbody>
                {data.databaseUsers.map((u) => (
                  <tr key={u.username} className="border-t">
                    <td className="px-4 py-2.5 font-mono text-xs">{u.username}</td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">{u.databaseName}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex flex-wrap gap-1">
                        {u.roles.slice(0, 3).map((r, i) => (
                          <Badge key={i} variant="secondary" className="text-xs py-0">{r.roleName}</Badge>
                        ))}
                        {u.roles.length > 3 && <span className="text-xs text-muted-foreground">+{u.roles.length - 3}</span>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      {/* Orgs & Projects */}
      {data.orgs.length > 0 && (
        <Section title={`Organizations & Projects`}>
          <div className="rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Organization</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Projects</th>
                </tr>
              </thead>
              <tbody>
                {data.orgs.filter((o) => !o.isDeleted).map((o) => (
                  <tr key={o.id} className="border-t">
                    <td className="px-4 py-2.5 font-medium">{o.name}</td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">
                      {data.projects.filter((p) => p.orgId === o.id).map((p) => p.name).join(', ') || '—'}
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
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-8">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="space-y-3">
          <Skeleton className="h-4 w-48" />
          {[1, 2, 3].map((j) => <Skeleton key={j} className="h-10 w-full" />)}
        </div>
      ))}
    </div>
  );
}
