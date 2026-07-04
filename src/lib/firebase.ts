// Server-only: Firebase Management API client.
import { getGoogleAccessToken, parseServiceAccount } from '@/lib/google-cloud';

const FIREBASE_SCOPES = 'https://www.googleapis.com/auth/firebase.readonly';

async function firebaseFetch(token: string, url: string) {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Firebase API error ${res.status}: ${text}`);
  }
  return res.json();
}

// ─── Types ──────────────────────────────────────────────────────────────────

export interface FirebaseApp {
  appId: string;
  displayName: string;
  platform: 'WEB' | 'ANDROID' | 'IOS';
}

export interface FirebaseProject {
  projectId: string;
  displayName: string;
  name: string;          // projects/{projectNumber}
  webApps: number;
  androidApps: number;
  iosApps: number;
}

export interface FirebaseAggregatedData {
  projectId: string;    // service account's project
  projectCount: number;
  projects: FirebaseProject[];
  totalWebApps: number;
  totalAndroidApps: number;
  totalIosApps: number;
}

// ─── API functions ───────────────────────────────────────────────────────────

export async function verifyFirebaseCredentials(serviceAccountJson: string): Promise<{ projectId: string; clientEmail: string }> {
  const sa = parseServiceAccount(serviceAccountJson);
  await getGoogleAccessToken(serviceAccountJson, FIREBASE_SCOPES);
  return { projectId: sa.project_id, clientEmail: sa.client_email };
}

export async function getFirebaseAggregatedData(serviceAccountJson: string): Promise<FirebaseAggregatedData> {
  const sa = parseServiceAccount(serviceAccountJson);
  const token = await getGoogleAccessToken(serviceAccountJson, FIREBASE_SCOPES);

  // List Firebase projects
  const projectsRes = await firebaseFetch(token, 'https://firebase.googleapis.com/v1beta1/projects?pageSize=100');
  const rawProjects = (projectsRes.results ?? []) as Array<{
    projectId: string;
    displayName?: string;
    name: string;
  }>;

  // Fetch app counts per project (parallelized, best-effort)
  const projects: FirebaseProject[] = await Promise.all(
    rawProjects.map(async (p) => {
      const [webRes, androidRes, iosRes] = await Promise.allSettled([
        firebaseFetch(token, `https://firebase.googleapis.com/v1beta1/projects/${p.projectId}/webApps?pageSize=100`),
        firebaseFetch(token, `https://firebase.googleapis.com/v1beta1/projects/${p.projectId}/androidApps?pageSize=100`),
        firebaseFetch(token, `https://firebase.googleapis.com/v1beta1/projects/${p.projectId}/iosApps?pageSize=100`),
      ]);

      return {
        projectId: p.projectId,
        displayName: p.displayName || p.projectId,
        name: p.name,
        webApps:     webRes.status     === 'fulfilled' ? (webRes.value.apps     ?? []).length : 0,
        androidApps: androidRes.status === 'fulfilled' ? (androidRes.value.apps ?? []).length : 0,
        iosApps:     iosRes.status     === 'fulfilled' ? (iosRes.value.apps     ?? []).length : 0,
      };
    }),
  );

  return {
    projectId:        sa.project_id,
    projectCount:     projects.length,
    projects,
    totalWebApps:     projects.reduce((s, p) => s + p.webApps, 0),
    totalAndroidApps: projects.reduce((s, p) => s + p.androidApps, 0),
    totalIosApps:     projects.reduce((s, p) => s + p.iosApps, 0),
  };
}
