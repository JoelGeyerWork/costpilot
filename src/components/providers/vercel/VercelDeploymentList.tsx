import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { VercelDeployment } from '@/lib/vercel';

function StateBadge({ state }: { state: string }) {
  const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
    READY: 'default',
    ERROR: 'destructive',
    BUILDING: 'secondary',
    CANCELED: 'outline',
  };
  return (
    <Badge variant={variants[state] ?? 'secondary'} className="capitalize text-xs">
      {state.toLowerCase()}
    </Badge>
  );
}

function buildDuration(dep: VercelDeployment): string {
  if (!dep.buildingAt || !dep.ready) return '—';
  const ms = dep.ready - dep.buildingAt;
  if (ms < 60000) return `${Math.round(ms / 1000)}s`;
  return `${Math.round(ms / 60000)}m`;
}

interface VercelDeploymentListProps {
  deployments: VercelDeployment[];
}

export function VercelDeploymentList({ deployments }: VercelDeploymentListProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Recent Deployments</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {deployments.length === 0 ? (
          <p className="text-sm text-muted-foreground p-6">No deployments found.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Project</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Build Time</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {deployments.slice(0, 10).map((dep) => (
                <TableRow key={dep.uid}>
                  <TableCell className="font-medium max-w-[160px] truncate">{dep.name}</TableCell>
                  <TableCell><StateBadge state={dep.state} /></TableCell>
                  <TableCell className="capitalize text-sm text-muted-foreground">
                    {dep.target ?? 'preview'}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{buildDuration(dep)}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(dep.createdAt).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
