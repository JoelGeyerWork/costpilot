import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DollarSign } from 'lucide-react';
import type { VercelBilling } from '@/lib/vercel';

interface VercelBillingCardProps {
  billing: VercelBilling;
}

export function VercelBillingCard({ billing }: VercelBillingCardProps) {
  const totalCost = billing.invoices?.reduce((sum, inv) => sum + (inv.amount ?? 0), 0) ?? 0;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
        <CardTitle className="text-sm font-medium">Billing</CardTitle>
        <DollarSign className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent className="space-y-3">
        {billing.plan ? (
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Plan:</span>
            <Badge variant="outline" className="capitalize">{billing.plan}</Badge>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Plan info unavailable</p>
        )}
        {billing.period && (
          <div className="text-xs text-muted-foreground">
            Period: {new Date(billing.period.start).toLocaleDateString()} –{' '}
            {new Date(billing.period.end).toLocaleDateString()}
          </div>
        )}
        {billing.invoices && billing.invoices.length > 0 && (
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Recent Invoices</p>
            {billing.invoices.slice(0, 3).map((inv) => (
              <div key={inv.id} className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{new Date(inv.date).toLocaleDateString()}</span>
                <div className="flex items-center gap-2">
                  <Badge variant={inv.state === 'paid' ? 'default' : 'secondary'} className="text-xs">
                    {inv.state}
                  </Badge>
                  <span className="font-medium">${(inv.amount / 100).toFixed(2)}</span>
                </div>
              </div>
            ))}
            {totalCost > 0 && (
              <div className="flex items-center justify-between text-sm font-semibold border-t pt-1 mt-2">
                <span>Total</span>
                <span>${(totalCost / 100).toFixed(2)}</span>
              </div>
            )}
          </div>
        )}
        {(!billing.invoices || billing.invoices.length === 0) && !billing.plan && (
          <p className="text-sm text-muted-foreground">
            Billing data is available for Vercel team accounts only.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
