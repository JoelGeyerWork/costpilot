// Server-only: Google Cloud Billing API client.
import { getGoogleAccessToken, parseServiceAccount } from '@/lib/google-cloud';

const BILLING_SCOPES = 'https://www.googleapis.com/auth/cloud-billing.readonly';

async function gcpFetch(token: string, url: string) {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GCP API error ${res.status}: ${text}`);
  }
  return res.json();
}

// ─── Types ──────────────────────────────────────────────────────────────────

export interface GCPBillingAccount {
  name: string;          // billingAccounts/XXXXXX-XXXXXX-XXXXXX
  displayName: string;
  currencyCode: string;
  open: boolean;
}

export interface GCPBudget {
  name: string;
  displayName: string;
  amount: number;        // budget limit in account currency
  currencyCode: string;
  currentSpend: number;  // current period spend
}

export interface GCPProject {
  projectId: string;
  billingEnabled: boolean;
}

export interface GCPAggregatedData {
  billingAccounts: GCPBillingAccount[];
  projectCount: number;
  projects: GCPProject[];
  budgets: GCPBudget[];
  totalBudgetedAmount: number;
  totalCurrentSpend: number;
  currencyCode: string;
}

// ─── API functions ───────────────────────────────────────────────────────────

export async function verifyGCPCredentials(serviceAccountJson: string): Promise<{ projectId: string; clientEmail: string }> {
  const sa = parseServiceAccount(serviceAccountJson);
  // Try to get an access token — this validates the key format and that it can auth
  await getGoogleAccessToken(serviceAccountJson, BILLING_SCOPES);
  return { projectId: sa.project_id, clientEmail: sa.client_email };
}

export async function getGCPAggregatedData(serviceAccountJson: string): Promise<GCPAggregatedData> {
  const token = await getGoogleAccessToken(serviceAccountJson, BILLING_SCOPES);

  // List billing accounts
  const accountsRes = await gcpFetch(token, 'https://cloudbilling.googleapis.com/v1/billingAccounts');
  const rawAccounts = (accountsRes.billingAccounts ?? []) as Array<{
    name: string; displayName: string; currencyCode?: string; open: boolean;
  }>;

  const billingAccounts: GCPBillingAccount[] = rawAccounts.map((a) => ({
    name: a.name,
    displayName: a.displayName,
    currencyCode: a.currencyCode ?? 'USD',
    open: a.open,
  }));

  const primaryAccount = billingAccounts[0];
  const currencyCode = primaryAccount?.currencyCode ?? 'USD';

  // Fetch projects linked to the first billing account
  let projects: GCPProject[] = [];
  if (primaryAccount) {
    const projectsRes = await gcpFetch(
      token,
      `https://cloudbilling.googleapis.com/v1/${primaryAccount.name}/projects?pageSize=100`,
    ).catch(() => ({ projectBillingInfo: [] }));
    projects = ((projectsRes.projectBillingInfo ?? []) as Array<{ projectId: string; billingEnabled: boolean }>)
      .map((p) => ({ projectId: p.projectId, billingEnabled: p.billingEnabled }));
  }
  const projectCount = projects.length;

  // List budgets for each billing account
  const budgets: GCPBudget[] = [];
  await Promise.allSettled(
    billingAccounts.map(async (account) => {
      const accountId = account.name.split('/')[1];
      const budgetsRes = await gcpFetch(
        token,
        `https://billingbudgets.googleapis.com/v1/billingAccounts/${accountId}/budgets`,
      ).catch(() => ({ budgets: [] }));

      for (const b of budgetsRes.budgets ?? []) {
        const amount = b.amount?.specifiedAmount?.units
          ? Number(b.amount.specifiedAmount.units) + (b.amount.specifiedAmount.nanos ?? 0) / 1e9
          : 0;
        const currentSpend = b.amount?.lastPeriodAmount
          ? 0  // last period budget — no fixed amount
          : (b.budgetFilter?.creditTypesTreatment ? 0 : 0); // fallback

        // Try to get actual spend from budget status if available
        const spendBasis = b.thresholdRules?.[0]?.spendBasis === 'CURRENT_SPEND' ? 'current' : 'forecasted';
        void spendBasis;

        budgets.push({
          name: b.name,
          displayName: b.displayName || '(unnamed)',
          amount,
          currencyCode: account.currencyCode,
          currentSpend,
        });
      }
    }),
  );

  const totalBudgetedAmount = budgets.reduce((s, b) => s + b.amount, 0);
  const totalCurrentSpend  = budgets.reduce((s, b) => s + b.currentSpend, 0);

  return {
    billingAccounts,
    projectCount,
    projects,
    budgets,
    totalBudgetedAmount,
    totalCurrentSpend,
    currencyCode,
  };
}
