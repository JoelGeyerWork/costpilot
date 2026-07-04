import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/mongodb';
import Project from '@/models/Project';
import Credential from '@/models/Credential';
import { SERVER_PROVIDERS } from '@/lib/providers/server';

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const body = await request.json();
  const { type, credentialId, config, enabled = true } = body;

  if (!type || !credentialId)
    return NextResponse.json({ error: 'type and credentialId are required' }, { status: 400 });

  if (!SERVER_PROVIDERS[type])
    return NextResponse.json({ error: 'Unknown provider type' }, { status: 400 });

  await connectToDatabase();

  // Verify the credential belongs to the current user
  const credential = await Credential.findOne({ _id: credentialId, userId });
  if (!credential)
    return NextResponse.json({ error: 'Credential not found' }, { status: 404 });

  // Prevent duplicate provider types
  const existing = await Project.findOne({ _id: id, userId });
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (existing.providers.some((p: { type: string }) => p.type === type))
    return NextResponse.json({ error: `A ${type} provider is already connected` }, { status: 409 });

  const project = await Project.findOneAndUpdate(
    { _id: id, userId },
    { $push: { providers: { type, credentialId, config: config ?? {}, enabled } } },
    { new: true },
  );

  return NextResponse.json({ project }, { status: 201 });
}

export async function DELETE(request: Request, { params }: Params) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const { type } = await request.json();
  if (!type) return NextResponse.json({ error: 'type is required' }, { status: 400 });

  await connectToDatabase();
  const project = await Project.findOneAndUpdate(
    { _id: id, userId },
    { $pull: { providers: { type } } },
    { new: true },
  );
  if (!project) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  return NextResponse.json({ project });
}
