import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/mongodb';
import Project from '@/models/Project';

const GEMINI_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:streamGenerateContent';

type Params = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Params) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: 'AI not configured — set GEMINI_API_KEY in your environment.' }, { status: 503 });

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  await connectToDatabase();
  const project = await Project.findOne({ _id: id, userId });
  if (!project) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const { messages, projectContext } = (await req.json()) as {
    messages: Array<{ role: 'user' | 'assistant'; content: string }>;
    projectContext: {
      projectId: string;
      projectName: string;
      projectDescription?: string;
      providerData: Record<string, unknown>;
    };
  };

  // System instruction contains NO user-controlled data
  const systemPrompt = `You are a cloud cost and usage analysis assistant embedded in CostPilot, a spend observability platform.

## Instructions
- Answer ONLY questions about this project's cloud costs, usage, infrastructure, providers, and the data provided.
- If asked about anything unrelated (general coding, politics, personal questions, etc.), politely decline and redirect to the project data.
- Be concise. Reference actual numbers from the data when relevant.
- Format costs as currency (USD). Format large numbers with commas or k/M suffixes.
- If data for a provider is null or missing, say so honestly.
- Do not hallucinate data that isn't in the context provided.`;

  // Project context is a user turn — treated as data, not instructions
  const contextTurn = {
    role: 'user',
    parts: [{ text: `Project: ${projectContext.projectName}${projectContext.projectDescription ? `\nDescription: ${projectContext.projectDescription}` : ''}\n\nCurrent Provider Data:\n${JSON.stringify(projectContext.providerData, null, 2)}` }],
  };

  const geminiMessages = [
    contextTurn,
    ...messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    })),
  ];

  const body = {
    system_instruction: { parts: [{ text: systemPrompt }] },
    contents: geminiMessages,
    generationConfig: { temperature: 0.2, maxOutputTokens: 1024 },
  };

  const geminiRes = await fetch(`${GEMINI_URL}?key=${apiKey}&alt=sse`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!geminiRes.ok || !geminiRes.body) {
    const text = await geminiRes.text();
    return NextResponse.json({ error: `Gemini error: ${text}` }, { status: 502 });
  }

  return new Response(geminiRes.body, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'X-Accel-Buffering': 'no',
    },
  });
}
