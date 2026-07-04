import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/mongodb';
import { decrypt } from '@/lib/encryption';
import { SERVER_PROVIDERS } from '@/lib/providers/server';
import Project from '@/models/Project';
import Credential from '@/models/Credential';

type Params = { params: Promise<{ id: string; provider: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id, provider } = await params;
  if (!mongoose.isValidObjectId(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const serverDef = SERVER_PROVIDERS[provider];
  if (!serverDef) {
    return NextResponse.json({ error: 'Unknown provider' }, { status: 400 });
  }

  await connectToDatabase();

  const project = await Project.findOne({ _id: id, userId });
  if (!project) return NextResponse.json({ error: 'Project not found' }, { status: 404 });

  const providerConfig = project.providers.find(
    (p: { type: string; enabled: boolean }) => p.type === provider && p.enabled,
  );
  if (!providerConfig) {
    return NextResponse.json({ error: `No enabled ${provider} provider on this project` }, { status: 400 });
  }

  const credential = await Credential.findOne({ _id: providerConfig.credentialId, userId });
  if (!credential) return NextResponse.json({ error: 'Credential not found' }, { status: 404 });

  const plaintext = decrypt(credential.encryptedData, credential.iv, credential.authTag);
  const creds = JSON.parse(plaintext) as Record<string, string>;
  const config = (providerConfig.config ?? {}) as Record<string, string>;

  const data = await serverDef.getData(creds, config);
  return NextResponse.json({ data });
}
