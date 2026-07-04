const CLERK_API = 'https://api.clerk.com/v1';

function authHeaders(secretKey: string) {
  return { Authorization: `Bearer ${secretKey}`, 'Content-Type': 'application/json' };
}

async function clerkFetch(secretKey: string, path: string) {
  const res = await fetch(`${CLERK_API}${path}`, { headers: authHeaders(secretKey) });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Clerk API error ${res.status}: ${text}`);
  }
  return res.json();
}

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface ClerkUser {
  id: string;
  firstName: string | null;
  lastName: string | null;
  emailAddresses: Array<{ emailAddress: string }>;
  createdAt: number;
  lastSignInAt: number | null;
  lastActiveAt: number | null;
  twoFactorEnabled: boolean;
  banned: boolean;
}

export interface ClerkOrganization {
  id: string;
  name: string;
  slug: string;
  membersCount: number;
  maxAllowedMemberships: number;
  createdAt: number;
}

export interface ClerkAggregatedData {
  totalUsers: number;
  activeUsers: number;
  organizationCount: number;
  recentUsers: ClerkUser[];
  organizations: ClerkOrganization[];
}

// ─── API functions ─────────────────────────────────────────────────────────────

export async function verifyClerkKey(
  secretKey: string,
): Promise<{ totalUsers: number }> {
  const data = await clerkFetch(secretKey, '/users/count');
  return { totalUsers: data.total_count ?? 0 };
}

export async function getClerkAggregatedData(
  secretKey: string,
): Promise<ClerkAggregatedData> {
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;

  const [totalRes, activeRes, orgsCountRes, recentUsersRes, orgsRes] = await Promise.allSettled([
    clerkFetch(secretKey, '/users/count'),
    clerkFetch(secretKey, `/users/count?last_active_at_since=${thirtyDaysAgo}`),
    clerkFetch(secretKey, '/organizations?limit=1'),
    clerkFetch(secretKey, '/users?limit=10&order_by=-created_at'),
    clerkFetch(secretKey, '/organizations?limit=20&include_members_count=true'),
  ]);

  const recentUsers: ClerkUser[] = recentUsersRes.status === 'fulfilled'
    ? ((recentUsersRes.value as Array<Record<string, unknown>>)).map((u) => ({
        id:               String(u.id ?? ''),
        firstName:        (u.first_name as string | null) ?? null,
        lastName:         (u.last_name  as string | null) ?? null,
        emailAddresses:   ((u.email_addresses ?? []) as Array<{ email_address: string }>)
                            .map((e) => ({ emailAddress: e.email_address })),
        createdAt:        Number(u.created_at ?? 0),
        lastSignInAt:     u.last_sign_in_at != null ? Number(u.last_sign_in_at) : null,
        lastActiveAt:     u.last_active_at  != null ? Number(u.last_active_at)  : null,
        twoFactorEnabled: Boolean(u.two_factor_enabled),
        banned:           Boolean(u.banned),
      }))
    : [];

  const organizations: ClerkOrganization[] = orgsRes.status === 'fulfilled'
    ? ((orgsRes.value as Array<Record<string, unknown>>) ?? []).map((o) => ({
        id:                    String(o.id ?? ''),
        name:                  String(o.name ?? ''),
        slug:                  String(o.slug ?? ''),
        membersCount:          Number(o.members_count ?? o.membersCount ?? 0),
        maxAllowedMemberships: Number(o.max_allowed_memberships ?? o.maxAllowedMemberships ?? 0),
        createdAt:             Number(o.created_at ?? o.createdAt ?? 0),
      }))
    : [];

  return {
    totalUsers:        totalRes.status     === 'fulfilled' ? (totalRes.value.total_count     ?? 0) : 0,
    activeUsers:       activeRes.status    === 'fulfilled' ? (activeRes.value.total_count    ?? 0) : 0,
    organizationCount: orgsCountRes.status === 'fulfilled' ? (orgsCountRes.value.total_count ?? 0) : 0,
    recentUsers,
    organizations,
  };
}
