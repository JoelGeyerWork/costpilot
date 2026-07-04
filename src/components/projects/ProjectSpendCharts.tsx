'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import {
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Skeleton } from '@/components/ui/skeleton';
import { PROVIDERS } from '@/lib/providers/index';

const PROVIDER_COLORS: Record<string, string> = {
  vercel:          'hsl(var(--chart-1))',
  'mongodb-atlas': 'hsl(var(--chart-2))',
  aws:             'hsl(var(--chart-3))',
  gcp:             'hsl(var(--chart-4))',
};

export interface ProviderSpendEntry {
  provider: string;
  data: unknown;
  loading: boolean;
}

function buildPieData(entries: ProviderSpendEntry[]) {
  return entries
    .map((e) => {
      const invoices = PROVIDERS[e.provider]?.extractInvoices(e.data) ?? [];
      const total = invoices.reduce((s, inv) => s + inv.amountCents, 0) / 100;
      return {
        name:  PROVIDERS[e.provider]?.label ?? e.provider,
        value: total,
        fill:  PROVIDER_COLORS[e.provider] ?? 'hsl(var(--chart-5))',
      };
    })
    .filter((d) => d.value > 0);
}

function buildLineData(entries: ProviderSpendEntry[]) {
  const monthMap: Record<string, Record<string, number>> = {};
  for (const entry of entries) {
    const invoices = PROVIDERS[entry.provider]?.extractInvoices(entry.data) ?? [];
    for (const inv of invoices) {
      const month = new Date(inv.date).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      if (!monthMap[month]) monthMap[month] = {};
      monthMap[month][entry.provider] = (monthMap[month][entry.provider] ?? 0) + inv.amountCents / 100;
    }
  }
  return Object.entries(monthMap)
    .sort(([a], [b]) => new Date(`01 ${a}`).getTime() - new Date(`01 ${b}`).getTime())
    .map(([month, values]) => ({ month, ...values }));
}


const pieConfig: ChartConfig = {
  vercel:          { label: 'Vercel',        color: 'hsl(var(--chart-1))' },
  'mongodb-atlas': { label: 'MongoDB Atlas', color: 'hsl(var(--chart-2))' },
  aws:             { label: 'AWS',           color: 'hsl(var(--chart-3))' },
  gcp:             { label: 'GCP',           color: 'hsl(var(--chart-4))' },
};

interface ProjectSpendChartsProps {
  entries: ProviderSpendEntry[];
}

export function ProjectSpendCharts({ entries }: ProjectSpendChartsProps) {
  const isLoading  = entries.some((e) => e.loading);
  const pieData    = buildPieData(entries);
  const lineData   = buildLineData(entries);
const hasSpend   = pieData.length > 0;
  const hasHistory = lineData.length > 0;

  const lineConfig: ChartConfig = Object.fromEntries(
    entries.map((e) => [
      e.provider,
      {
        label: PROVIDERS[e.provider]?.label ?? e.provider,
        color: PROVIDER_COLORS[e.provider] ?? 'hsl(var(--chart-4))',
      },
    ])
  );

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {/* ── Pie: spend by provider ── */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Spend by Provider</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center h-52">
              <Skeleton className="h-40 w-40 rounded-full" />
            </div>
          ) : !hasSpend ? (
            <div className="flex items-center justify-center h-52 text-sm text-muted-foreground">
              No billing data available
            </div>
          ) : (
            <>
              <ChartContainer config={pieConfig} className="h-52 w-full">
                <PieChart>
                  <Tooltip
                    formatter={(v: number) => [`$${v.toFixed(2)}`, '']}
                    contentStyle={{ fontSize: 12, borderRadius: 8 }}
                  />
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius="55%"
                    outerRadius="80%"
                    paddingAngle={3}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.fill} />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 pt-1">
                {pieData.map((entry) => (
                  <div key={entry.name} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <div className="h-2 w-2 shrink-0 rounded-sm" style={{ backgroundColor: entry.fill }} />
                    {entry.name}
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* ── Line: spend over time ── */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Spend Over Time</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2 pt-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          ) : !hasHistory ? (
            <div className="flex items-center justify-center h-52 text-sm text-muted-foreground">
              No billing history available
            </div>
          ) : (
            <ChartContainer config={lineConfig} className="h-52 w-full">
              <LineChart data={lineData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis
                  tickFormatter={(v) => `$${v}`}
                  tick={{ fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  width={40}
                />
                <ChartTooltip content={<ChartTooltipContent formatter={(v) => `$${Number(v).toFixed(2)}`} />} />
                {entries.map((e) => {
                  const color = PROVIDER_COLORS[e.provider] ?? 'hsl(var(--chart-4))';
                  return (
                    <Line
                      key={e.provider}
                      type="monotone"
                      dataKey={e.provider}
                      stroke={color}
                      strokeWidth={2}
                      dot={{ r: 3, fill: color, strokeWidth: 0 }}
                      activeDot={{ r: 5, fill: color, strokeWidth: 0 }}
                    />
                  );
                })}
              </LineChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      {/* ── Stat: total spend ── */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Total Spend</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-52">
          {isLoading ? (
            <Skeleton className="h-10 w-32" />
          ) : (
            <span className="text-5xl font-bold tabular-nums">
              ${pieData.reduce((s, d) => s + d.value, 0).toFixed(2)}
            </span>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
