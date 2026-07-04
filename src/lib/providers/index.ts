// Client-safe: no server-only imports.

export interface CredentialField {
  key: string;
  label: string;
  type?: 'text' | 'password' | 'textarea';
  placeholder?: string;
  hint?: string;
  required?: boolean;
}

export interface ConfigField {
  key: string;
  label: string;
  placeholder?: string;
  optional?: boolean;
}

export interface ProviderDef {
  id: string;
  label: string;
  description: string;
  available: boolean;
  credentialFields: CredentialField[];
  configFields: ConfigField[];
  compatibleWith?: string[];   // other provider IDs whose credentials can be reused
  extractInvoices: (data: unknown) => { date: string; amountCents: number }[];
  testResultMessage: (response: Record<string, unknown>) => string;
}

export const PROVIDERS: Record<string, ProviderDef> = {
  vercel: {
    id: 'vercel',
    label: 'Vercel',
    description: 'Create a token at vercel.com/account/tokens with read access.',
    available: true,
    credentialFields: [
      { key: 'token', label: 'API Token', type: 'password', placeholder: 'vercel_••••••••', required: true },
      { key: 'teamId', label: 'Team ID', type: 'text', placeholder: 'team_xxxxxxxxxxxx', hint: 'Required for team accounts.' },
    ],
    configFields: [
      { key: 'teamId', label: 'Team ID', placeholder: 'team_xxx', optional: true },
      { key: 'projectId', label: 'Project ID', placeholder: 'prj_xxx', optional: true },
    ],
    extractInvoices: (data: unknown) => {
      const d = data as { billing?: { invoices?: Array<{ date: string; amount?: number }> } } | null;
      return (d?.billing?.invoices ?? []).map((inv) => ({ date: inv.date, amountCents: inv.amount ?? 0 }));
    },
    testResultMessage: (response) => {
      const user = response.user as { name?: string; email?: string } | undefined;
      return `Connected as ${user?.name || user?.email || 'unknown'}`;
    },
  },

  'mongodb-atlas': {
    id: 'mongodb-atlas',
    label: 'MongoDB Atlas',
    description: 'Create a programmatic API key at cloud.mongodb.com → Access Manager → API Keys.',
    available: true,
    credentialFields: [
      { key: 'publicKey', label: 'Public Key', type: 'text', placeholder: 'abcdefgh', required: true },
      { key: 'privateKey', label: 'Private Key', type: 'password', placeholder: '••••••••-••••-••••-••••-••••••••••••', required: true },
    ],
    configFields: [
      { key: 'orgId', label: 'Organization ID', placeholder: 'org_xxx', optional: true },
      { key: 'groupId', label: 'Project / Group ID', placeholder: 'proj_xxx', optional: true },
    ],
    extractInvoices: (data: unknown) => {
      const d = data as { invoices?: Array<{ created: string; totalCents?: number }> } | null;
      return (d?.invoices ?? []).map((inv) => ({ date: inv.created, amountCents: inv.totalCents ?? 0 }));
    },
    testResultMessage: (response) => {
      const orgs = response.orgs as unknown[] | undefined;
      return `Connected — ${orgs?.length ?? 0} org(s) found`;
    },
  },

  clerk: {
    id: 'clerk',
    label: 'Clerk',
    description: 'Use your Clerk Secret Key (sk_live_… or sk_test_…) from the Clerk Dashboard → API Keys.',
    available: true,
    credentialFields: [
      { key: 'secretKey', label: 'Secret Key', type: 'password', placeholder: 'sk_live_••••••••', required: true },
    ],
    configFields: [],
    extractInvoices: () => [],   // Clerk does not expose billing via API
    testResultMessage: (response) =>
      `Connected — ${Number(response.totalUsers ?? 0).toLocaleString()} users`,
  },

  'google-ai': {
    id: 'google-ai',
    label: 'Google AI Studio',
    description: 'Create an API key at aistudio.google.com → Get API key.',
    available: true,
    credentialFields: [
      { key: 'apiKey', label: 'API Key', type: 'password', placeholder: 'AIza••••••••', required: true },
    ],
    configFields: [],
    extractInvoices: () => [],   // Google AI Studio has no billing API
    testResultMessage: (response) =>
      `Connected — ${Number(response.modelCount ?? 0)} models available`,
  },

  mapbox: {
    id: 'mapbox',
    label: 'Mapbox',
    description: 'Use a secret token (sk.*) with the tokens:read scope from account.mapbox.com/access-tokens.',
    available: true,
    credentialFields: [
      { key: 'accessToken', label: 'Secret Token', type: 'password', placeholder: 'sk.eyJ1•••', required: true },
    ],
    configFields: [],
    extractInvoices: () => [],   // Mapbox has no billing API
    testResultMessage: (response) => `Connected as ${response.username ?? 'unknown'}`,
  },

  gcp: {
    id: 'gcp',
    label: 'Google Cloud',
    description: 'Create a service account at console.cloud.google.com → IAM → Service Accounts, grant it the "Billing Account Viewer" role, generate a JSON key, and paste the full key file contents below. Make sure the Cloud Billing API is enabled for your project at console.developers.google.com/apis/api/cloudbilling.googleapis.com/overview.',
    available: true,
    compatibleWith: ['firebase'],
    credentialFields: [
      {
        key: 'serviceAccountJson',
        label: 'Service Account JSON',
        type: 'textarea',
        placeholder: '{\n  "type": "service_account",\n  "project_id": "...",\n  ...\n}',
        hint: 'Paste the full contents of the downloaded .json key file. The Cloud Billing API must be enabled in your project — visit console.developers.google.com/apis/api/cloudbilling.googleapis.com/overview to enable it.',
        required: true,
      },
    ],
    configFields: [],
    extractInvoices: () => [],   // GCP billing requires BigQuery export for line-item invoices
    testResultMessage: (response) =>
      `Connected as ${response.clientEmail ?? 'unknown'} (project: ${response.projectId ?? '—'})`,
  },

  firebase: {
    id: 'firebase',
    label: 'Firebase',
    description: 'Uses the same service account JSON as Google Cloud. Grant the service account the "Firebase Viewer" role in your project IAM settings.',
    available: true,
    compatibleWith: ['gcp'],
    credentialFields: [
      {
        key: 'serviceAccountJson',
        label: 'Service Account JSON',
        type: 'textarea',
        placeholder: '{\n  "type": "service_account",\n  "project_id": "...",\n  ...\n}',
        hint: 'Same key file as Google Cloud — the service account needs Firebase Viewer access.',
        required: true,
      },
    ],
    configFields: [],
    extractInvoices: () => [],   // Firebase billing flows through GCP Cloud Billing
    testResultMessage: (response) =>
      `Connected — ${Number(response.projectCount ?? 0)} Firebase project(s)`,
  },

  'balldontlie': {
    id: 'balldontlie',
    label: 'Ball Don\'t Lie',
    description: 'Track your NBA API subscription tier and cost. Get your API key at app.balldontlie.io.',
    available: true,
    credentialFields: [
      { key: 'apiKey', label: 'API Key', type: 'password', placeholder: 'your-api-key', required: true },
    ],
    configFields: [],
    extractInvoices: (data: unknown) => {
      const d = data as { tierInfo?: { monthlyCostCents?: number } } | null;
      const cents = d?.tierInfo?.monthlyCostCents ?? 0;
      if (cents === 0) return [];
      return [{ date: new Date().toISOString(), amountCents: cents }];
    },
    testResultMessage: (response) =>
      `Connected — ${String(response.tier ?? 'Free')} tier · ${Number(response.teamCount ?? 30)} teams`,
  },

  aws: {
    id: 'aws',
    label: 'AWS',
    description: 'Cost Explorer, EC2, S3 and more',
    available: false,
    credentialFields: [],
    configFields: [],
    extractInvoices: () => [],
    testResultMessage: () => 'Connected',
  },
};

export const PROVIDER_LIST = Object.values(PROVIDERS);
export const PROVIDER_IDS = Object.keys(PROVIDERS);
