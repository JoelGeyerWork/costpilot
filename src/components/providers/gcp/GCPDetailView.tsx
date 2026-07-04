'use client';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { AlertCircle } from 'lucide-react';
import type { GCPAggregatedData } from '@/lib/gcp';

interface Props { data: GCPAggregatedData | null; loading: boolean; error: string | null; }

function fmtCurrency(amount: number, currency = 'USD') {
  if (amount === 0) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
}

export function GCPDetailView({ data, loading, error }: Props) {
  if (loading) return <LoadingSkeleton />;
  if (error)   return <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertDescription>{error}</AlertDescription></Alert>;
  if (!data)   return null;

  return (
    <div className="space-y-8">

      <Section title="Billing accounts">
        <div className="rounded-lg border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Name</th>
                <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">ID</th>
                <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Currency</th>
                <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.billingAccounts.map((a) => (
                <tr key={a.name} className="border-t">
                  <td className="px-4 py-2.5 font-medium">{a.displayName}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">{a.name.replace('billingAccounts/', '')}</td>
                  <td className="px-4 py-2.5">{a.currencyCode}</td>
                  <td className="px-4 py-2.5">
                    <Badge variant={a.open ? 'default' : 'secondary'} className="text-xs py-0">
                      {a.open ? 'Open' : 'Closed'}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {data.projects.length > 0 && (
        <Section title={`Projects (${data.projectCount})`}>
          <div className="rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Project ID</th>
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Billing</th>
                </tr>
              </thead>
              <tbody>
                {data.projects.map((p) => (
                  <tr key={p.projectId} className="border-t">
                    <td className="px-4 py-2.5 font-mono text-xs">{p.projectId}</td>
                    <td className="px-4 py-2.5">
                      <Badge variant={p.billingEnabled ? 'default' : 'secondary'} className="text-xs py-0">
                        {p.billingEnabled ? 'Enabled' : 'Disabled'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      {data.budgets.length > 0 && (
        <Section title={`Budgets (${data.budgets.length})`}>
          <div className="space-y-4">
            {data.budgets.map((b, i) => {
              const pct = b.amount > 0 ? Math.min(100, (b.currentSpend / b.amount) * 100) : 0;
              return (
                <div key={i} className="rounded-lg border p-4 space-y-2">
                  <div className="flex justify-between items-start">
                    <p className="font-medium text-sm">{b.displayName}</p>
                    <span className="text-sm font-semibold">{fmtCurrency(b.amount, b.currencyCode)}</span>
                  </div>
                  {b.amount > 0 && (
                    <>
                      <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${pct > 90 ? 'bg-destructive' : pct > 75 ? 'bg-yellow-500' : 'bg-blue-500'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {fmtCurrency(b.currentSpend, b.currencyCode)} spent · {Math.round(pct)}% of budget
                      </p>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </Section>
      )}

      <Section title="About this integration">
        <p className="text-sm text-muted-foreground">
          Line-item cost breakdowns by service require enabling Cloud Billing export to BigQuery.
          Budget spend data shown above comes from the Cloud Billing Budget API.
        </p>
      </Section>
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
      {[1, 2, 3].map((i) => (
        <div key={i} className="space-y-3">
          <Skeleton className="h-4 w-36" />
          {[1, 2].map((j) => <Skeleton key={j} className="h-16 w-full" />)}
        </div>
      ))}
    </div>
  );
}
