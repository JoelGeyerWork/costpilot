'use client';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, Globe, Smartphone, Apple } from 'lucide-react';
import type { FirebaseAggregatedData } from '@/lib/firebase';

interface Props { data: FirebaseAggregatedData | null; loading: boolean; error: string | null; }

export function FirebaseDetailView({ data, loading, error }: Props) {
  if (loading) return <LoadingSkeleton />;
  if (error)   return <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertDescription>{error}</AlertDescription></Alert>;
  if (!data)   return null;

  return (
    <div className="space-y-8">

      <Section title="Overview">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard label="Projects"   value={String(data.projectCount)} />
          <StatCard label="Web apps"   value={String(data.totalWebApps)} />
          <StatCard label="Android"    value={String(data.totalAndroidApps)} />
          <StatCard label="iOS"        value={String(data.totalIosApps)} />
        </div>
      </Section>

      {data.projects.length > 0 && (
        <Section title={`Projects (${data.projects.length})`}>
          <div className="space-y-3">
            {data.projects.map((p) => (
              <div key={p.projectId} className="rounded-lg border p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-medium text-sm">{p.displayName}</p>
                    <p className="text-xs text-muted-foreground font-mono">{p.projectId}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {p.webApps + p.androidApps + p.iosApps} app{p.webApps + p.androidApps + p.iosApps !== 1 ? 's' : ''}
                  </span>
                </div>
                <div className="flex gap-4 text-sm">
                  <AppCount icon={Globe}       label="Web"     count={p.webApps} />
                  <AppCount icon={Smartphone}  label="Android" count={p.androidApps} />
                  <AppCount icon={Apple}       label="iOS"     count={p.iosApps} />
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      <Section title="About this integration">
        <p className="text-sm text-muted-foreground">
          Firebase billing flows through Google Cloud Billing. Add a Google Cloud provider to
          this project to see Firebase costs alongside other GCP services.
        </p>
      </Section>
    </div>
  );
}

function AppCount({ icon: Icon, label, count }: { icon: typeof Globe; label: string; count: number }) {
  return (
    <div className="flex items-center gap-1.5 text-muted-foreground">
      <Icon className="h-3.5 w-3.5" />
      <span className="text-xs">{count} {label}</span>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-4 space-y-1">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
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
      <div className="grid grid-cols-4 gap-4">{[1,2,3,4].map((i) => <Skeleton key={i} className="h-20" />)}</div>
      <div className="space-y-3">{[1,2,3].map((i) => <Skeleton key={i} className="h-28 w-full" />)}</div>
    </div>
  );
}
