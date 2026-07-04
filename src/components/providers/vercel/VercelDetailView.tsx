'use client';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, CheckCircle, XCircle, Clock, Globe, Users, DollarSign } from 'lucide-react';
import type { VercelAggregatedData } from '@/lib/vercel';

interface Props { data: VercelAggregatedData | null; loading: boolean; error: string | null; }

const STATE_ICON: Record<string, React.ReactNode> = {
  READY:    <CheckCircle className="h-3.5 w-3.5 text-green-500" />,
  ERROR:    <XCircle    className="h-3.5 w-3.5 text-destructive" />,
  BUILDING: <Clock      className="h-3.5 w-3.5 text-yellow-500" />,
  CANCELED: <XCircle    className="h-3.5 w-3.5 text-muted-foreground" />,
};

function fmtBytes(bytes: number) {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(2)} GB`;
  if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(1)} MB`;
  if (bytes >= 1e3) return `${(bytes / 1e3).toFixed(0)} KB`;
  return `${bytes} B`;
}

export function VercelDetailView({ data, loading, error }: Props) {
  if (loading) return <LoadingSkeleton />;
  if (error)   return <ErrorAlert message={error} />;
  if (!data)   return null;

  // Aggregate charges by service
  const byService = data.charges.reduce<Record<string, number>>((acc, c) => {
    if (c.ChargeCategory === 'Usage') {
      acc[c.ServiceName] = (acc[c.ServiceName] ?? 0) + c.BilledCost;
    }
    return acc;
  }, {});
  const serviceRows = Object.entries(byService)
    .sort(([, a], [, b]) => b - a)
    .map(([name, cost]) => [name, `$${cost.toFixed(4)}`]);
  const totalBilled = data.charges
    .filter((c) => c.ChargeCategory === 'Usage')
    .reduce((s, c) => s + c.BilledCost, 0);

  return (
    <div className="space-y-8">

      {/* Billing charges — most valuable section */}
      {serviceRows.length > 0 ? (
        <Section title={`Billing — current month ($${totalBilled.toFixed(2)} total)`} icon={DollarSign}>
          <Table
            headers={['Service', 'Billed (USD)']}
            rows={serviceRows}
          />
        </Section>
      ) : (
        <Section title="Billing" icon={DollarSign}>
          <p className="text-sm text-muted-foreground">
            {data.billing?.plan
              ? `Plan: ${data.billing.plan}. No itemised charges for the current month yet.`
              : 'Itemised billing is only available for team accounts.'}
          </p>
          {(data.billing?.invoices ?? []).length > 0 && (
            <div className="mt-3">
              <Table
                headers={['Date', 'Amount', 'Status']}
                rows={(data.billing.invoices ?? []).map((inv) => [
                  new Date(inv.date).toLocaleDateString(),
                  `$${(inv.amount / 100).toFixed(2)}`,
                  inv.state,
                ])}
              />
            </div>
          )}
        </Section>
      )}

      {/* Team members */}
      {data.members.length > 0 && (
        <Section title={`Team members (${data.members.length})`} icon={Users}>
          <Table
            headers={['Name', 'Username', 'Role', 'Joined']}
            rows={data.members.map((m) => [
              m.name ?? m.email,
              m.username,
              m.role,
              new Date(m.createdAt).toLocaleDateString(),
            ])}
          />
        </Section>
      )}

      {/* Domains */}
      {data.domains.length > 0 && (() => {
        const domainChargeCost = data.charges
          .filter((c) => c.ChargeCategory === 'Usage' && c.ServiceName.toLowerCase().includes('domain'))
          .reduce((s, c) => s + c.BilledCost, 0);
        return (
          <Section
            title={`Domains (${data.domains.length})${domainChargeCost > 0 ? ` — $${domainChargeCost.toFixed(2)} billed this month` : ''}`}
            icon={Globe}
          >
            <div className="rounded-lg border overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Domain</th>
                    <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Status</th>
                    <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">CDN</th>
                    <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Source</th>
                    <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Renewal/yr</th>
                    <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Added</th>
                  </tr>
                </thead>
                <tbody>
                  {data.domains.map((d) => (
                    <tr key={d.id} className="border-t">
                      <td className="px-4 py-2.5 font-medium">{d.name}</td>
                      <td className="px-4 py-2.5">
                        <Badge variant={d.verified ? 'default' : 'secondary'} className="text-xs py-0">
                          {d.verified ? 'Verified' : 'Unverified'}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-xs">{d.cdnEnabled ? 'On' : 'Off'}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{d.boughtAt ? 'Purchased' : 'External'}</td>
                      <td className="px-4 py-2.5 text-xs font-medium">
                        {d.renewalPrice != null
                          ? `$${d.renewalPrice.toFixed(2)}${d.renewalPeriod && d.renewalPeriod > 1 ? ` /${d.renewalPeriod}yr` : ''}`
                          : <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{new Date(d.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        );
      })()}

      {/* Usage */}
      {data.usage && Object.keys(data.usage).length > 0 && (
        <Section title="Usage this period">
          {data.usage.bandwidth && <UsageStat label="Bandwidth" {...data.usage.bandwidth} />}
          {data.usage.serverlessFunctionExecution && <UsageStat label="Serverless execution" {...data.usage.serverlessFunctionExecution} />}
          {data.usage.edgeFunctionExecution && <UsageStat label="Edge function execution" {...data.usage.edgeFunctionExecution} />}
        </Section>
      )}

      {/* Projects */}
      {data.projects.length > 0 && (
        <Section title={`Projects (${data.projects.length})`}>
          <Table
            headers={['Name', 'Framework', 'Updated']}
            rows={data.projects.map((p) => [
              p.name,
              p.framework ?? '—',
              new Date(p.updatedAt).toLocaleDateString(),
            ])}
          />
        </Section>
      )}

      {/* Deployments */}
      {data.deployments.length > 0 && (
        <Section title={`Recent Deployments (${data.deployments.length})`}>
          <div className="rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Deployment</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">State</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Target</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Date</th>
                </tr>
              </thead>
              <tbody>
                {data.deployments.map((d) => (
                  <tr key={d.uid} className="border-t">
                    <td className="px-4 py-2.5 font-mono text-xs max-w-[200px] truncate">{d.url ?? d.name}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-1.5">
                        {STATE_ICON[d.state] ?? <Clock className="h-3.5 w-3.5 text-muted-foreground" />}
                        <span className="text-xs">{d.state}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      {d.target && <Badge variant="secondary" className="text-xs py-0">{d.target}</Badge>}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">{new Date(d.createdAt).toLocaleDateString()}</td>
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

void fmtBytes; // used in parent scope for domains

function UsageStat({ label, used, limit, unit }: { label: string; used: number; limit?: number; unit: string }) {
  const pct = limit ? Math.min(100, (used / limit) * 100) : null;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono text-xs">{used.toLocaleString()} {unit}{limit ? ` / ${limit.toLocaleString()}` : ''}</span>
      </div>
      {pct !== null && (
        <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
          <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
        </div>
      )}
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

function Table({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return (
    <div className="rounded-lg border overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-muted/50">
          <tr>{headers.map((h) => <th key={h} className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t">
              {row.map((cell, j) => <td key={j} className="px-4 py-2.5">{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ErrorAlert({ message }: { message: string }) {
  return <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertDescription>{message}</AlertDescription></Alert>;
}

function LoadingSkeleton() {
  return (
    <div className="space-y-8">
      {[1, 2, 3].map((i) => (
        <div key={i} className="space-y-3">
          <Skeleton className="h-4 w-32" />
          {[1, 2, 3, 4].map((j) => <Skeleton key={j} className="h-8 w-full" />)}
        </div>
      ))}
    </div>
  );
}
