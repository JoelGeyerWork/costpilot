const VERCEL_API = 'https://api.vercel.com';

function authHeaders(token: string) {
  return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
}

async function vercelFetch(token: string, path: string) {
  const res = await fetch(`${VERCEL_API}${path}`, { headers: authHeaders(token) });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Vercel API error ${res.status}: ${text}`);
  }
  return res.json();
}

export interface VercelUser {
  user: { id: string; name: string; email: string; username: string };
}

export async function verifyToken(token: string): Promise<VercelUser> {
  return vercelFetch(token, '/v2/user');
}

export interface VercelProject {
  id: string;
  name: string;
  framework: string | null;
  updatedAt: number;
  latestDeployments?: VercelDeployment[];
}

export async function getProjects(token: string, teamId?: string): Promise<VercelProject[]> {
  const query = teamId ? `?teamId=${teamId}` : '';
  const data = await vercelFetch(token, `/v9/projects${query}`);
  return data.projects ?? [];
}

export interface VercelDeployment {
  uid: string;
  name: string;
  url: string;
  state: string;
  createdAt: number;
  buildingAt?: number;
  ready?: number;
  target?: string;
  meta?: Record<string, string>;
}

export async function getDeployments(
  token: string,
  projectId?: string,
  teamId?: string,
  limit = 20
): Promise<VercelDeployment[]> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (projectId) params.set('projectId', projectId);
  if (teamId) params.set('teamId', teamId);
  const data = await vercelFetch(token, `/v6/deployments?${params}`);
  return data.deployments ?? [];
}

export interface VercelUsage {
  bandwidth?: { used: number; limit?: number; unit: string };
  serverlessFunctionExecution?: { used: number; limit?: number; unit: string };
  edgeFunctionExecution?: { used: number; limit?: number; unit: string };
}

export async function getUsage(token: string, teamId?: string): Promise<VercelUsage> {
  try {
    const query = teamId ? `?teamId=${teamId}` : '';
    const data = await vercelFetch(token, `/v2/usage${query}`);
    return data;
  } catch {
    // Usage endpoint may not be available on all plans
    return {};
  }
}

export interface VercelBilling {
  plan?: string;
  period?: { start: string; end: string };
  addons?: Array<{ product: string; price: number }>;
  invoices?: Array<{
    id: string;
    amount: number;
    date: string;
    state: string;
  }>;
  balance?: number;
}

export async function getBilling(token: string, teamId?: string): Promise<VercelBilling> {
  try {
    if (!teamId) return {};
    const data = await vercelFetch(token, `/v2/teams/${teamId}/billing`);
    return data;
  } catch {
    return {};
  }
}

export interface VercelCharge {
  ServiceName: string;
  ServiceCategory: string;
  BilledCost: number;
  EffectiveCost: number;
  BillingCurrency: string;
  ChargeCategory: string;
  ChargePeriodStart: string;
  ConsumedQuantity: number;
  ConsumedUnit: string;
  Tags?: { ProjectId?: string; ProjectName?: string };
}

export async function getBillingCharges(token: string, teamId?: string): Promise<VercelCharge[]> {
  try {
    if (!teamId) return [];
    const now = new Date();
    const from = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const to   = now.toISOString();
    const params = new URLSearchParams({ from, to, teamId });
    const res = await fetch(`${VERCEL_API}/v1/billing/charges?${params}`, {
      headers: authHeaders(token),
    });
    if (!res.ok) return [];
    const text = await res.text();
    return text.trim().split('\n').filter(Boolean).map((line) => JSON.parse(line) as VercelCharge);
  } catch {
    return [];
  }
}

export interface VercelMember {
  uid: string;
  username: string;
  email: string;
  name?: string;
  role: string;
  createdAt: number;
}

export async function getTeamMembers(token: string, teamId?: string): Promise<VercelMember[]> {
  try {
    if (!teamId) return [];
    const data = await vercelFetch(token, `/v3/teams/${teamId}/members?limit=100`);
    return data.members ?? [];
  } catch {
    return [];
  }
}

export interface VercelDomain {
  id: string;
  name: string;
  verified: boolean;
  cdnEnabled: boolean;
  createdAt: number;
  boughtAt?: number;
  renewalPrice?: number;   // USD/year — only present for Vercel-purchased domains
  renewalPeriod?: number;  // years
}

export async function getDomains(token: string, teamId?: string): Promise<VercelDomain[]> {
  try {
    const query = teamId ? `?teamId=${teamId}&limit=100` : '?limit=100';
    const data = await vercelFetch(token, `/v5/domains${query}`);
    const domains: VercelDomain[] = data.domains ?? [];

    // For purchased domains, fetch renewal prices in parallel
    const purchased = domains.filter((d) => d.boughtAt != null);
    if (purchased.length > 0) {
      const prices = await Promise.allSettled(
        purchased.map((d) =>
          vercelFetch(token, `/v4/domains/price?name=${encodeURIComponent(d.name)}&type=renewal`)
            .then((r) => ({ name: d.name, price: r.price as number, period: r.period as number }))
            .catch(() => null),
        ),
      );
      const priceMap = new Map<string, { price: number; period: number }>();
      for (const result of prices) {
        if (result.status === 'fulfilled' && result.value) {
          priceMap.set(result.value.name, { price: result.value.price, period: result.value.period });
        }
      }
      for (const domain of domains) {
        const p = priceMap.get(domain.name);
        if (p) { domain.renewalPrice = p.price; domain.renewalPeriod = p.period; }
      }
    }

    return domains;
  } catch {
    return [];
  }
}

export interface VercelAggregatedData {
  user: VercelUser['user'] | null;
  projects: VercelProject[];
  deployments: VercelDeployment[];
  usage: VercelUsage;
  billing: VercelBilling;
  charges: VercelCharge[];
  members: VercelMember[];
  domains: VercelDomain[];
}

export async function getAggregatedData(
  token: string,
  teamId?: string,
  projectId?: string
): Promise<VercelAggregatedData> {
  const [userRes, projectsRes, deploymentsRes, usageRes, billingRes, chargesRes, membersRes, domainsRes] =
    await Promise.allSettled([
      verifyToken(token),
      getProjects(token, teamId),
      getDeployments(token, projectId, teamId),
      getUsage(token, teamId),
      getBilling(token, teamId),
      getBillingCharges(token, teamId),
      getTeamMembers(token, teamId),
      getDomains(token, teamId),
    ]);

  return {
    user:        userRes.status        === 'fulfilled' ? userRes.value.user    : null,
    projects:    projectsRes.status    === 'fulfilled' ? projectsRes.value     : [],
    deployments: deploymentsRes.status === 'fulfilled' ? deploymentsRes.value  : [],
    usage:       usageRes.status       === 'fulfilled' ? usageRes.value        : {},
    billing:     billingRes.status     === 'fulfilled' ? billingRes.value      : {},
    charges:     chargesRes.status     === 'fulfilled' ? chargesRes.value      : [],
    members:     membersRes.status     === 'fulfilled' ? membersRes.value      : [],
    domains:     domainsRes.status     === 'fulfilled' ? domainsRes.value      : [],
  };
}
