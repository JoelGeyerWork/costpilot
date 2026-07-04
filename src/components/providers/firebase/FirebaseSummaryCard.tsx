'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FolderOpen, Globe, Smartphone, Apple, ExternalLink, AlertCircle } from 'lucide-react';
import { ProviderLogo } from '@/components/shared/ProviderLogo';
import type { FirebaseAggregatedData } from '@/lib/firebase';

interface FirebaseSummaryCardProps {
  data: FirebaseAggregatedData | null;
  loading: boolean;
  error: string | null;
}

export function FirebaseSummaryCard({ data, loading, error }: FirebaseSummaryCardProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <ProviderLogo provider="firebase" size="sm" />
          <CardTitle className="text-base font-semibold">Firebase</CardTitle>
          <a
            href="https://console.firebase.google.com"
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
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-5 w-12" />
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Stat icon={FolderOpen} label="Projects"  value={data ? String(data.projectCount)     : '—'} />
              <Stat icon={Globe}      label="Web apps"  value={data ? String(data.totalWebApps)     : '—'} />
              <Stat icon={Smartphone} label="Android"   value={data ? String(data.totalAndroidApps) : '—'} />
              <Stat icon={Apple}      label="iOS"       value={data ? String(data.totalIosApps)     : '—'} />
            </div>

            {data && data.projects.length > 0 && (
              <div className="mt-4 space-y-1">
                <p className="text-xs text-muted-foreground font-medium mb-1.5">Projects</p>
                {data.projects.slice(0, 5).map((p) => {
                  const totalApps = p.webApps + p.androidApps + p.iosApps;
                  return (
                    <div key={p.projectId} className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground truncate max-w-[65%]">
                        {p.displayName}
                      </span>
                      <span className="text-muted-foreground tabular-nums">
                        {totalApps} app{totalApps !== 1 ? 's' : ''}
                      </span>
                    </div>
                  );
                })}
                {data.projects.length > 5 && (
                  <p className="text-xs text-muted-foreground">+{data.projects.length - 5} more</p>
                )}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function Stat({ icon: Icon, label, value }: { icon: typeof FolderOpen; label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="h-3 w-3" />{label}
      </div>
      <span className="text-lg font-semibold leading-tight">{value}</span>
    </div>
  );
}
