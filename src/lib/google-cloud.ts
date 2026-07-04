// Server-only: uses Node.js crypto for RS256 JWT signing.
import crypto from 'crypto';

export interface ServiceAccount {
  type: string;
  project_id: string;
  private_key_id: string;
  private_key: string;
  client_email: string;
  client_id: string;
  token_uri: string;
}

export function parseServiceAccount(json: string): ServiceAccount {
  try {
    const sa = JSON.parse(json) as ServiceAccount;
    if (sa.type !== 'service_account' || !sa.private_key || !sa.client_email) {
      throw new Error('Invalid service account JSON');
    }
    return sa;
  } catch {
    throw new Error('Invalid service account JSON — paste the full contents of the downloaded key file');
  }
}

function base64url(buf: Buffer): string {
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function makeJWT(sa: ServiceAccount, scopes: string): string {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
  const payload = base64url(Buffer.from(JSON.stringify({
    iss: sa.client_email,
    scope: scopes,
    aud: sa.token_uri || 'https://oauth2.googleapis.com/token',
    exp: now + 3600,
    iat: now,
  })));
  const signing = `${header}.${payload}`;
  const sign = crypto.createSign('RSA-SHA256');
  sign.update(signing);
  const sig = base64url(sign.sign(sa.private_key));
  return `${signing}.${sig}`;
}

export async function getGoogleAccessToken(serviceAccountJson: string, scopes: string): Promise<string> {
  const sa = parseServiceAccount(serviceAccountJson);
  const jwt = makeJWT(sa, scopes);

  const res = await fetch(sa.token_uri || 'https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Google OAuth2 error: ${text}`);
  }

  const data = await res.json() as { access_token: string };
  return data.access_token;
}
