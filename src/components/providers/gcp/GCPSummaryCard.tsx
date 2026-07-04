'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Building2, FolderOpen, Wallet, ExternalLink, AlertCircle } from 'lucide-react';
import { ProviderLogo } from '@/components/shared/ProviderLogo';
import type { GCPAggregatedData } from '@/lib/gcp';

interface GCPSummaryCardProps {
  data: GCPAggregatedData | null;
  loading: boolean;
  error: string | null;
}

export function GCPSummaryCard({ data, loading, error }: GCPSummaryCardProps) {
  const primaryAccount = data?.billingAccounts[0];

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <ProviderLogo provider="gcp" size="sm" />
          <CardTitle className="text-base font-semibold">Google Cloud</CardTitle>
          <a
            href="https://console.cloud.google.com/billing"
            target="_blank"
            rel="noopener noreferrer"
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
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
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-5 w-12" />
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-4">
              <Stat
                icon={Building2}
                label="Billing account"
                value={primaryAccount?.displayName ?? '—'}
              />
              <Stat
                icon={FolderOpen}
                label="Projects"
                value={data ? String(data.projectCount) : '—'}
              />
              <Stat
                icon={Wallet}
                label="Budgets"
                value={data ? String(data.budgets.length) : '—'}
              />
            </div>

            {data && data.budgets.length > 0 && (
              <div className="mt-4 space-y-2">
                <p className="text-xs text-muted-foreground font-medium">Budgets</p>
                {data.budgets.slice(0, 4).map((b, i) => (
                  <div key={i} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground truncate max-w-[60%]">
                        {b.displayName}
                      </span>
                      <span className="font-semibold tabular-nums">
                        {fmtCurrency(b.amount, b.currencyCode)}
                      </span>
                    </div>
                    {b.amount > 0 && (
                      <div className="h-1 w-full rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-blue-500"
                          style={{ width: `${Math.min(100, (b.currentSpend / b.amount) * 100)}%` }}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {data && data.billingAccounts.length > 1 && (
              <p className="mt-3 text-xs text-muted-foreground">
                +{data.billingAccounts.length - 1} more billing account(s)
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function fmtCurrency(amount: number, currency = 'USD'): string {
  if (amount === 0) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
}

function Stat({ icon: Icon, label, value }: { icon: typeof Building2; label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="h-3 w-3" />{label}
      </div>
      <span className="text-sm font-semibold leading-tight truncate">{value}</span>
    </div>
  );
}
