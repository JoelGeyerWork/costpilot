'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import type { VercelUsage } from '@/lib/vercel';

interface VercelBandwidthChartProps {
  usage: VercelUsage;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

const chartConfig: ChartConfig = {
  used: { label: 'Used', color: 'hsl(var(--chart-1))' },
  limit: { label: 'Limit', color: 'hsl(var(--chart-2))' },
};

export function VercelBandwidthChart({ usage }: VercelBandwidthChartProps) {
  const bw = usage.bandwidth;

  const data = bw
    ? [
        { name: 'Bandwidth', used: bw.used, limit: bw.limit ?? 0 },
      ]
    : [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Bandwidth Usage</CardTitle>
        {bw && (
          <p className="text-sm text-muted-foreground">
            {formatBytes(bw.used)} used
            {bw.limit ? ` of ${formatBytes(bw.limit)}` : ''}
          </p>
        )}
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Bandwidth data unavailable for this account tier.
          </p>
        ) : (
          <ChartContainer config={chartConfig} className="h-48 w-full">
            <BarChart data={data} layout="vertical">
              <CartesianGrid horizontal={false} />
              <XAxis type="number" tickFormatter={formatBytes} />
              <YAxis type="category" dataKey="name" width={80} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="used" fill="var(--color-used)" radius={4} />
              {bw?.limit && <Bar dataKey="limit" fill="var(--color-limit)" radius={4} opacity={0.3} />}
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
