import { createHash } from 'crypto';

const ATLAS_API = 'https://cloud.mongodb.com/api/atlas/v2';
const ACCEPT = 'application/vnd.atlas.2023-02-01+json';

function md5(s: string) {
  return createHash('md5').update(s).digest('hex');
}

/** HTTP Digest Authentication for the Atlas Admin API. */
async function atlasFetch(
  publicKey: string,
  privateKey: string,
  path: string,
  method = 'GET',
): Promise<unknown> {
  const url = `${ATLAS_API}${path}`;

  // 1. Probe — expect 401 with WWW-Authenticate
  const probe = await fetch(url, { method, headers: { Accept: ACCEPT } });

  if (probe.status !== 401) {
    if (!probe.ok) throw new Error(`Atlas API ${probe.status}: ${await probe.text()}`);
    return probe.json();
  }

  const wwwAuth = probe.headers.get('WWW-Authenticate') ?? '';
  const realm  = wwwAuth.match(/realm="([^"]+)"/)?.[1]  ?? '';
  const nonce  = wwwAuth.match(/nonce="([^"]+)"/)?.[1]  ?? '';
  const qop    = wwwAuth.match(/qop="?([^",\s]+)"?/)?.[1] ?? 'auth';
  const opaque = wwwAuth.match(/opaque="([^"]+)"/)?.[1] ?? '';

  const uri    = new URL(url).pathname + (new URL(url).search || '');
  const nc     = '00000001';
  const cnonce = Math.random().toString(36).slice(2, 10);
  const ha1    = md5(`${publicKey}:${realm}:${privateKey}`);
  const ha2    = md5(`${method}:${uri}`);
  const resp   = md5(`${ha1}:${nonce}:${nc}:${cnonce}:${qop}:${ha2}`);

  const parts = [
    `Digest username="${publicKey}"`,
    `realm="${realm}"`,
    `nonce="${nonce}"`,
    `uri="${uri}"`,
    `qop=${qop}`,
    `nc=${nc}`,
    `cnonce="${cnonce}"`,
    `response="${resp}"`,
    ...(opaque ? [`opaque="${opaque}"`] : []),
  ];

  // 2. Authenticated request
  const res = await fetch(url, {
    method,
    headers: { Accept: ACCEPT, Authorization: parts.join(', ') },
  });
  if (!res.ok) throw new Error(`Atlas API ${res.status}: ${await res.text()}`);
  return res.json();
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AtlasOrg {
  id: string;
  name: string;
  isDeleted: boolean;
}

export interface AtlasProject {
  id: string;
  name: string;
  orgId: string;
  clusterCount: number;
  created: string;
}

export interface AtlasCluster {
  id: string;
  name: string;
  stateName: string;
  mongoDBVersion: string;
  providerSettings: { instanceSizeName: string; providerName: string; regionName: string };
  paused: boolean;
}

export interface AtlasLineItem {
  clusterName?: string;
  groupName?: string;
  sku: string;
  unitPriceDollars: number;
  totalPriceCents: number;
  quantity: number;
}

export interface AtlasInvoice {
  id: string;
  created: string;
  startDate: string;
  endDate: string;
  subtotalCents: number;
  totalCents: number;
  statusName: string;
  lineItems: AtlasLineItem[];
}

export interface AtlasDatabaseUser {
  username: string;
  databaseName: string;
  roles: Array<{ roleName: string; databaseName: string }>;
}

export interface AtlasAggregatedData {
  orgs: AtlasOrg[];
  projects: AtlasProject[];
  clusters: AtlasCluster[];
  invoices: AtlasInvoice[];
  databaseUsers: AtlasDatabaseUser[];
}

// ─── API functions ─────────────────────────────────────────────────────────────

export async function verifyAtlasCredentials(
  publicKey: string,
  privateKey: string,
): Promise<{ valid: boolean; orgs: AtlasOrg[] }> {
  const data = (await atlasFetch(publicKey, privateKey, '/orgs')) as { results: AtlasOrg[] };
  return { valid: true, orgs: data.results ?? [] };
}

export async function getAtlasProjects(
  publicKey: string,
  privateKey: string,
  orgId?: string,
): Promise<AtlasProject[]> {
  const path = orgId ? `/orgs/${orgId}/groups` : '/groups';
  const data = (await atlasFetch(publicKey, privateKey, path)) as { results: AtlasProject[] };
  return data.results ?? [];
}

export async function getAtlasClusters(
  publicKey: string,
  privateKey: string,
  groupId: string,
): Promise<AtlasCluster[]> {
  const data = (await atlasFetch(publicKey, privateKey, `/groups/${groupId}/clusters`)) as {
    results: Array<Record<string, unknown>>;
  };
  return (data.results ?? []).map((c) => {
    const ps = (c.providerSettings ?? {}) as Record<string, unknown>;
    return {
      id:             String(c.id ?? ''),
      name:           String(c.name ?? ''),
      stateName:      String(c.stateName ?? ''),
      mongoDBVersion: String(c.mongoDBVersion ?? ''),
      paused:         Boolean(c.paused),
      providerSettings: {
        instanceSizeName: String(ps.instanceSizeName ?? ps.instanceSize ?? '—'),
        providerName:     String(ps.providerName ?? '—'),
        regionName:       String(ps.regionName ?? ps.backingProviderName ?? '—'),
      },
    };
  });
}

export async function getAtlasInvoices(
  publicKey: string,
  privateKey: string,
  orgId: string,
): Promise<AtlasInvoice[]> {
  const data = (await atlasFetch(publicKey, privateKey, `/orgs/${orgId}/invoices`)) as {
    results: AtlasInvoice[];
  };
  const results = data.results ?? [];
  return (results as unknown as Array<Record<string, unknown>>)
    .map((inv) => ({
      id:            String(inv.id ?? ''),
      created:       String(inv.created ?? ''),
      startDate:     String(inv.startDate ?? ''),
      endDate:       String(inv.endDate ?? ''),
      subtotalCents: Number(inv.subtotalCents ?? 0),
      totalCents:    Number(inv.totalCents ?? 0),
      statusName:    String(inv.statusName ?? ''),
      lineItems:     (inv.lineItems as AtlasLineItem[] | undefined) ?? [],
    }))
    .sort((a, b) => new Date(b.created).getTime() - new Date(a.created).getTime());
}

export async function getAtlasDatabaseUsers(
  publicKey: string,
  privateKey: string,
  groupId: string,
): Promise<AtlasDatabaseUser[]> {
  const data = (await atlasFetch(publicKey, privateKey, `/groups/${groupId}/databaseUsers`)) as {
    results: AtlasDatabaseUser[];
  };
  return data.results ?? [];
}

export async function getAtlasAggregatedData(
  publicKey: string,
  privateKey: string,
  orgId?: string,
  groupId?: string,
): Promise<AtlasAggregatedData> {
  const [orgsRes, projectsRes] = await Promise.allSettled([
    verifyAtlasCredentials(publicKey, privateKey),
    getAtlasProjects(publicKey, privateKey, orgId),
  ]);

  const orgs = orgsRes.status === 'fulfilled' ? orgsRes.value.orgs : [];
  const projects = projectsRes.status === 'fulfilled' ? projectsRes.value : [];
  const resolvedGroupId = groupId ?? projects[0]?.id;

  const [clustersRes, invoicesRes, dbUsersRes] = await Promise.allSettled([
    resolvedGroupId
      ? getAtlasClusters(publicKey, privateKey, resolvedGroupId)
      : Promise.resolve([] as AtlasCluster[]),
    orgId
      ? getAtlasInvoices(publicKey, privateKey, orgId)
      : Promise.resolve([] as AtlasInvoice[]),
    resolvedGroupId
      ? getAtlasDatabaseUsers(publicKey, privateKey, resolvedGroupId)
      : Promise.resolve([] as AtlasDatabaseUser[]),
  ]);

  return {
    orgs,
    projects,
    clusters:      clustersRes.status  === 'fulfilled' ? clustersRes.value  : [],
    invoices:      invoicesRes.status  === 'fulfilled' ? invoicesRes.value  : [],
    databaseUsers: dbUsersRes.status   === 'fulfilled' ? dbUsersRes.value   : [],
  };
}
