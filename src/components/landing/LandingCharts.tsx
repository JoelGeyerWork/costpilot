'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ChartConfig, ChartContainer, ChartTooltip,
  ChartTooltipContent, ChartLegend, ChartLegendContent,
} from '@/components/ui/chart';
import {
  PieChart, Pie, Cell,
  LineChart, Line, XAxis, YAxis, CartesianGrid,
} from 'recharts';

const PIE_DATA = [
  { name: 'Vercel',        value: 42.50,  fill: 'hsl(var(--chart-1))' },
  { name: 'MongoDB Atlas', value: 89.00,  fill: 'hsl(var(--chart-2))' },
  { name: 'Google Cloud',  value: 128.40, fill: 'hsl(var(--chart-3))' },
  { name: 'Mapbox',        value: 39.99,  fill: 'hsl(var(--chart-4))' },
  { name: 'Ball Don\'t Lie', value: 39.99, fill: 'hsl(var(--chart-5))' },
];

const LINE_DATA = [
  { month: "Oct '24", vercel: 38.00, atlas: 75.00, gcp: 110.00, mapbox: 39.99 },
  { month: "Nov '24", vercel: 41.20, atlas: 82.50, gcp: 118.00, mapbox: 39.99 },
  { month: "Dec '24", vercel: 39.80, atlas: 85.00, gcp: 125.00, mapbox: 39.99 },
  { month: "Jan '25", vercel: 43.10, atlas: 88.00, gcp: 130.00, mapbox: 39.99 },
  { month: "Feb '25", vercel: 41.75, atlas: 91.20, gcp: 128.40, mapbox: 39.99 },
  { month: "Mar '25", vercel: 42.50, atlas: 89.00, gcp: 128.40, mapbox: 39.99 },
];

const pieConfig: ChartConfig = {
  vercel:  { label: 'Vercel',          color: 'hsl(var(--chart-1))' },
  atlas:   { label: 'MongoDB Atlas',   color: 'hsl(var(--chart-2))' },
  gcp:     { label: 'Google Cloud',    color: 'hsl(var(--chart-3))' },
  mapbox:  { label: 'Mapbox',          color: 'hsl(var(--chart-4))' },
  bdl:     { label: "Ball Don't Lie",  color: 'hsl(var(--chart-5))' },
};

const lineConfig: ChartConfig = {
  vercel:  { label: 'Vercel',        color: 'hsl(var(--chart-1))' },
  atlas:   { label: 'MongoDB Atlas', color: 'hsl(var(--chart-2))' },
  gcp:     { label: 'Google Cloud',  color: 'hsl(var(--chart-3))' },
  mapbox:  { label: 'Mapbox',        color: 'hsl(var(--chart-4))' },
};

export function LandingCharts() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Spend by Provider</CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer config={pieConfig} className="h-56 w-full">
            <PieChart>
              <ChartTooltip
                content={<ChartTooltipContent nameKey="name" formatter={(v) => `$${Number(v).toFixed(2)}`} />}
              />
              <Pie
                data={PIE_DATA}
                dataKey="value"
                nameKey="name"
                innerRadius="55%"
                outerRadius="80%"
                paddingAngle={3}
              >
                {PIE_DATA.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Pie>
              <ChartLegend content={<ChartLegendContent nameKey="name" />} />
            </PieChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Spend Over Time</CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer config={lineConfig} className="h-56 w-full">
            <LineChart data={LINE_DATA} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis
                tickFormatter={(v) => `$${v}`}
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={44}
              />
              <ChartTooltip content={<ChartTooltipContent formatter={(v) => `$${Number(v).toFixed(2)}`} />} />
              {(['vercel', 'atlas', 'gcp', 'mapbox'] as const).map((key, i) => (
                <Line
                  key={key}
                  type="monotone"
                  dataKey={key}
                  stroke={`hsl(var(--chart-${i + 1}))`}
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                />
              ))}
            </LineChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  );
}
