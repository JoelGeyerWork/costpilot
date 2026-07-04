const GOOGLE_AI_API = 'https://generativelanguage.googleapis.com/v1beta';

async function googleAIFetch(apiKey: string, path: string) {
  const res = await fetch(`${GOOGLE_AI_API}${path}`, {
    headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Google AI API error ${res.status}: ${text}`);
  }
  return res.json();
}

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface GoogleAIModel {
  name: string;
  displayName: string;
  description: string;
  version: string;
  inputTokenLimit: number;
  outputTokenLimit: number;
  supportedGenerationMethods: string[];
}

export interface GoogleAIAggregatedData {
  models: GoogleAIModel[];
  generativeModels: number;   // support generateContent
  embeddingModels: number;    // support embedContent
}

// ─── API functions ─────────────────────────────────────────────────────────────

export async function verifyGoogleAIKey(
  apiKey: string,
): Promise<{ modelCount: number }> {
  const data = await googleAIFetch(apiKey, '/models?pageSize=50');
  return { modelCount: (data.models ?? []).length };
}

export async function getGoogleAIAggregatedData(
  apiKey: string,
): Promise<GoogleAIAggregatedData> {
  const data = await googleAIFetch(apiKey, '/models?pageSize=100');
  const models: GoogleAIModel[] = data.models ?? [];

  return {
    models,
    generativeModels: models.filter((m) =>
      m.supportedGenerationMethods?.includes('generateContent')
    ).length,
    embeddingModels: models.filter((m) =>
      m.supportedGenerationMethods?.includes('embedContent')
    ).length,
  };
}
