'use client';

import { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { RefreshCw, AlertCircle, TriangleAlert } from 'lucide-react';
import { MetricCard } from '@/components/shared/MetricCard';
import { VercelDeploymentList } from './VercelDeploymentList';
import { VercelBandwidthChart } from './VercelBandwidthChart';
import { VercelBillingCard } from './VercelBillingCard';
import { DashboardSkeleton } from '@/components/shared/LoadingSkeleton';
import type { VercelAggregatedData } from '@/lib/vercel';
import { Activity, Globe, Rocket, DollarSign } from 'lucide-react';

interface VercelCardProps {
  projectId: string;
}

export function VercelCard({ projectId }: VercelCardProps) {
  const [data, setData] = useState<VercelAggregatedData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fetched, setFetched] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/providers/vercel/data`);
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to fetch Vercel data');
      }
      const json = await res.json();
      setData(json.data);
      setFetched(true);
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  if (!fetched && !loading) {
    return (
      <div className="flex flex-col items-center py-10 gap-4">
        <TriangleAlert className="h-8 w-8 text-muted-foreground" />
        <p className="text-muted-foreground text-sm">Click to load live Vercel data</p>
        <Button onClick={fetchData}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Load Vercel Data
        </Button>
      </div>
    );
  }

  if (loading) return <DashboardSkeleton />;

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription className="flex items-center justify-between">
          <span>{error}</span>
          <Button size="sm" variant="outline" onClick={fetchData}>Retry</Button>
        </AlertDescription>
      </Alert>
    );
  }

  if (!data) return null;

  const deploymentCount = data.deployments.length;
  const readyCount = data.deployments.filter((d) => d.state === 'READY').length;
  const bwUsed = data.usage.bandwidth?.used ?? 0;
  const projectCount = data.projects.length;

  function formatBytes(bytes: number): string {
    if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
    return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Vercel</h2>
        <Button size="sm" variant="outline" onClick={fetchData}>
          <RefreshCw className="h-3 w-3 mr-1" />
          Refresh
        </Button>
      </div>

      {/* Metric row */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <MetricCard
          title="Projects"
          value={String(projectCount)}
          description="Total Vercel projects"
          icon={Globe}
        />
        <MetricCard
          title="Deployments"
          value={String(deploymentCount)}
          description={`${readyCount} successful`}
          icon={Rocket}
        />
        <MetricCard
          title="Bandwidth Used"
          value={bwUsed ? formatBytes(bwUsed) : 'N/A'}
          description="Current billing period"
          icon={Activity}
        />
        <MetricCard
          title="Monthly Cost"
          value={data.billing.plan ? `Plan: ${data.billing.plan}` : 'N/A'}
          description="See billing section"
          icon={DollarSign}
        />
      </div>

      {/* Charts & tables */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <VercelBillingCard billing={data.billing} />
        <VercelBandwidthChart usage={data.usage} />
      </div>

      <VercelDeploymentList deployments={data.deployments} />
    </div>
  );
}
