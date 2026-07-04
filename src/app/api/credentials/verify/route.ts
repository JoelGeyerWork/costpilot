import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { PROVIDERS } from '@/lib/providers/index';
import { SERVER_PROVIDERS } from '@/lib/providers/server';

export async function POST(request: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { provider } = body;

  const clientDef = PROVIDERS[provider];
  const serverDef = SERVER_PROVIDERS[provider];
  if (!clientDef || !serverDef) {
    return NextResponse.json({ error: 'Unknown provider' }, { status: 400 });
  }

  // Validate required fields
  for (const key of serverDef.requiredCredFields) {
    if (!body[key]) {
      return NextResponse.json({ error: `${key} is required` }, { status: 400 });
    }
  }

  // Build creds object from all credential fields present in body
  const creds: Record<string, string> = {};
  for (const field of clientDef.credentialFields) {
    if (body[field.key]) creds[field.key] = body[field.key];
  }

  try {
    const result = await serverDef.verify(creds);
    return NextResponse.json({ valid: true, ...(result as Record<string, unknown>) });
  } catch (err) {
    console.error('[verify] credential check failed:', err);
    return NextResponse.json(
      { valid: false, error: 'Verification failed — check your credentials and try again.' },
      { status: 400 }
    );
  }
}
