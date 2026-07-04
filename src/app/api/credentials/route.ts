import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { encrypt } from '@/lib/encryption';
import { PROVIDERS } from '@/lib/providers/index';
import { SERVER_PROVIDERS } from '@/lib/providers/server';
import Credential from '@/models/Credential';

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await connectToDatabase();
  const credentials = await Credential.find({ userId })
    .select('-encryptedData -iv -authTag')
    .sort({ createdAt: -1 });

  return NextResponse.json({ credentials });
}

export async function POST(request: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { name, provider } = body;

  if (!name || !provider) {
    return NextResponse.json({ error: 'name and provider are required' }, { status: 400 });
  }

  const clientDef = PROVIDERS[provider];
  const serverDef = SERVER_PROVIDERS[provider];
  if (!clientDef || !serverDef) {
    return NextResponse.json({ error: 'Unknown provider' }, { status: 400 });
  }

  // Validate required credential fields
  for (const key of serverDef.requiredCredFields) {
    if (!body[key]) {
      return NextResponse.json({ error: `${key} is required` }, { status: 400 });
    }
  }

  // Collect all non-empty credential fields
  const credFields: Record<string, string> = {};
  for (const field of clientDef.credentialFields) {
    if (body[field.key] !== undefined && body[field.key] !== '') {
      credFields[field.key] = body[field.key];
    }
  }

  const { encrypted, iv, authTag } = encrypt(JSON.stringify(credFields));

  await connectToDatabase();
  const credential = await Credential.create({
    userId,
    name,
    provider,
    encryptedData: encrypted,
    iv,
    authTag,
  });

  return NextResponse.json(
    { credential: { _id: credential._id, name: credential.name, provider: credential.provider, createdAt: credential.createdAt } },
    { status: 201 }
  );
}
