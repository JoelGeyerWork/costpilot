const MAPBOX_API = 'https://api.mapbox.com';

/** Extract the Mapbox account username encoded in the token payload. */
function usernameFromToken(token: string): string {
  try {
    const payload = token.split('.')[1];
    const json = JSON.parse(Buffer.from(payload, 'base64').toString('utf-8'));
    if (!json.u) throw new Error('No username in token');
    return json.u as string;
  } catch {
    throw new Error('Invalid Mapbox token — expected sk.* or pk.* format');
  }
}

async function mapboxFetch(accessToken: string, path: string) {
  const sep = path.includes('?') ? '&' : '?';
  const res = await fetch(`${MAPBOX_API}${path}${sep}access_token=${accessToken}`);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Mapbox API error ${res.status}: ${text}`);
  }
  return res.json();
}

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface MapboxTilesetActivity {
  id: string;
  request_count: number;
  last_modified: string;
}

export interface MapboxStyle {
  id: string;
  name: string;
  visibility: string;   // 'public' | 'private'
  modified: string;
  billableUploadSize: number;  // bytes
}

export interface MapboxDataset {
  id: string;
  name: string;
  description: string;
  features: number;
  size: number;         // bytes
  modified: string;
}

export interface MapboxAggregatedData {
  username: string;
  totalRequests30d: number;
  tilesetActivity: MapboxTilesetActivity[];
  styleCount: number;
  datasetCount: number;
  styles: MapboxStyle[];
  datasets: MapboxDataset[];
}

// ─── API functions ─────────────────────────────────────────────────────────────

export async function verifyMapboxToken(
  accessToken: string,
): Promise<{ username: string }> {
  const username = usernameFromToken(accessToken);
  // Lightweight verify — retrieves info about the token itself
  await mapboxFetch(accessToken, `/tokens/v2?access_token=${accessToken}`);
  return { username };
}

export async function getMapboxAggregatedData(
  accessToken: string,
): Promise<MapboxAggregatedData> {
  const username = usernameFromToken(accessToken);

  const [activityRes, stylesRes, datasetsRes] = await Promise.allSettled([
    mapboxFetch(accessToken, `/activity/v1/${username}/tilesets?sortby=requests&orderby=desc&limit=100`),
    mapboxFetch(accessToken, `/styles/v1/${username}?limit=100`),
    mapboxFetch(accessToken, `/datasets/v1/${username}?limit=100`),
  ]);

  const tilesetActivity: MapboxTilesetActivity[] =
    activityRes.status === 'fulfilled' ? (activityRes.value ?? []) : [];

  const rawStyles = stylesRes.status === 'fulfilled' ? (stylesRes.value ?? []) : [];
  const styles: MapboxStyle[] = (rawStyles as Array<Record<string, unknown>>).map((s) => ({
    id:                 String(s.id ?? ''),
    name:               String(s.name ?? '(unnamed)'),
    visibility:         String(s.visibility ?? 'private'),
    modified:           String(s.modified ?? ''),
    billableUploadSize: Number(s.billableUploadSize ?? 0),
  }));

  const rawDatasets = datasetsRes.status === 'fulfilled' ? (datasetsRes.value ?? []) : [];
  const datasets: MapboxDataset[] = (rawDatasets as Array<Record<string, unknown>>).map((d) => ({
    id:          String(d.id ?? ''),
    name:        String(d.name ?? '(unnamed)'),
    description: String(d.description ?? ''),
    features:    Number(d.features ?? 0),
    size:        Number(d.size ?? 0),
    modified:    String(d.modified ?? ''),
  }));

  return {
    username,
    totalRequests30d: tilesetActivity.reduce((sum, t) => sum + (t.request_count ?? 0), 0),
    tilesetActivity,
    styleCount:   styles.length,
    datasetCount: datasets.length,
    styles,
    datasets,
  };
}
