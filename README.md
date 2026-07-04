# CostPilot

A SaaS spend observability platform. Store provider credentials, group them into projects, and get a unified view of cloud costs and usage across Vercel, MongoDB Atlas, Clerk, and more.

---

## Tech Stack

- **Framework** — Next.js 16 (App Router) + TypeScript
- **Styling** — Tailwind CSS + shadcn/ui
- **Auth** — Clerk (`@clerk/nextjs`)
- **Database** — MongoDB via Mongoose
- **Encryption** — AES-256-GCM (Node.js `crypto`)
- **Charts** — Recharts (via shadcn `chart`)
- **Icons** — Lucide + `react-icons/si` (brand logos)

---

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.local.example` to `.env.local` and fill in the values:

```bash
cp .env.local.example .env.local
```

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk publishable key |
| `CLERK_SECRET_KEY` | Clerk secret key |
| `MONGODB_URI` | MongoDB connection string |
| `ENCRYPTION_KEY` | 64-character hex string (32 bytes) — generate with `openssl rand -hex 32` |
| `GEMINI_API_KEY` | Google Gemini API key — enables the AI chat assistant on project pages. Get one free at [aistudio.google.com/apikey](https://aistudio.google.com/apikey). Optional — the button is hidden if unset. |

### 3. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Project Structure

```
src/
  app/
    (auth)/                         # Clerk sign-in / sign-up pages
    (dashboard)/
      layout.tsx                    # Auth guard + sidebar layout
      projects/
        page.tsx                    # /projects — project list
        new/page.tsx                # /projects/new — create project wizard
        [id]/
          page.tsx                  # /projects/[id] — project dashboard (provider cards + AI chat)
          providers/[provider]/
            page.tsx                # /projects/[id]/providers/[provider] — provider detail page
      credentials/
        page.tsx                    # /credentials — credential list
        new/page.tsx                # /credentials/new — add credential
    api/
      credentials/
        route.ts                    # GET list, POST create (generic via registry)
        [id]/route.ts               # DELETE
        verify/route.ts             # POST — test a credential (generic via registry)
      projects/
        route.ts                    # GET list, POST create
        [id]/
          route.ts                  # GET, DELETE
          providers/
            route.ts                # POST add provider, DELETE remove provider
            [provider]/data/        # GET live data — single dynamic route for all providers
          chat/route.ts             # POST — Gemini AI chat with project context
  components/
    layout/                         # Sidebar, Header
    credentials/                    # CredentialCard, CredentialForm
    projects/                       # ProjectCard, ProjectForm, AddProviderDialog,
                                    # ProjectSpendCharts, ProjectChatPanel
    providers/
      registry.tsx                  # SUMMARY_CARDS + DETAIL_VIEWS maps
      vercel/                       # VercelSummaryCard, VercelDetailView
      mongodb-atlas/                # AtlasSummaryCard, AtlasDetailView
      clerk/                        # ClerkSummaryCard, ClerkDetailView
      google-ai/                    # GoogleAISummaryCard, GoogleAIDetailView
      mapbox/                       # MapboxSummaryCard, MapboxDetailView
      gcp/                          # GCPSummaryCard, GCPDetailView
      firebase/                     # FirebaseSummaryCard, FirebaseDetailView
      balldontlie/                  # BallDontLieSummaryCard, BallDontLieDetailView
    shared/                         # EmptyState, LoadingSkeleton, ProviderLogo
  lib/
    mongodb.ts                      # Mongoose singleton
    encryption.ts                   # AES-256-GCM helpers
    vercel.ts                       # Vercel REST API client
    mongodb-atlas.ts                # Atlas Admin API client (Digest Auth)
    clerk-billing.ts                # Clerk Backend API client
    google-ai.ts                    # Google AI Studio API client
    google-cloud.ts                 # Shared GCP/Firebase JWT + OAuth2 token helper
    gcp.ts                          # Google Cloud Billing API client
    firebase.ts                     # Firebase Management API client
    mapbox.ts                       # Mapbox API client
    balldontlie.ts                  # Ball Don't Lie NBA API client
    providers/
      index.ts                      # Client-safe registry — field defs, invoice extraction, labels
      server.ts                     # Server-only registry — verify and getData functions
  models/
    Credential.ts                   # Mongoose model — encrypted credential storage
    Project.ts                      # Mongoose model — project + provider list
  proxy.ts                          # Clerk auth middleware (Next.js 16)
```

---

## Provider Registry

All provider-specific logic is centralised in a registry. The API routes, forms, and project dashboard are fully generic — they read from the registry at runtime rather than containing hard-coded `if/else` chains per provider.

| Registry file | What it holds |
|---|---|
| `src/lib/providers/index.ts` | Labels, credential field definitions, config field definitions, invoice extraction, test result message formatting |
| `src/lib/providers/server.ts` | Server-side `verify` and `getData` functions, required credential field names |
| `src/components/providers/registry.tsx` | Map of provider id → summary card React component |

### Provider validation

Provider IDs are validated at the **API layer** (credentials and data routes check against the registry), not in Mongoose. Mongoose schemas intentionally have no `enum` constraint on the `provider`/`type` fields. This avoids a Next.js hot-reload pitfall where Mongoose caches the compiled model and never picks up enum changes added after the first compile.

---

## Adding a New Provider

Only 7 focused files need to be created or modified.

---

### Step 1 — Create the API client library

Create `src/lib/<provider>.ts`. Export:

- A **credential verification function** (called by the registry's `verify` entry).
- A **data aggregation function** (called by the registry's `getData` entry).
- A **TypeScript interface** for the aggregated data (e.g. `AwsAggregatedData`).

```
src/lib/vercel.ts          ← reference: Bearer token auth
src/lib/mongodb-atlas.ts   ← reference: HTTP Digest auth
```

The aggregated data type should include a billing/invoice list so the spend charts work automatically.

---

### Step 2 — Register the provider in `src/lib/providers/index.ts`

Add an entry to the `PROVIDERS` map:

```ts
aws: {
  id: 'aws',
  label: 'AWS',
  description: 'Create an IAM Access Key at console.aws.amazon.com.',
  available: true,
  credentialFields: [
    { key: 'accessKeyId',     label: 'Access Key ID',     required: true },
    { key: 'secretAccessKey', label: 'Secret Access Key', type: 'password', required: true },
  ],
  configFields: [
    { key: 'accountId', label: 'Account ID', placeholder: '123456789012', optional: true },
  ],
  extractInvoices: (data: unknown) => {
    const d = data as { invoices?: Array<{ date: string; amountCents?: number }> } | null;
    return (d?.invoices ?? []).map((inv) => ({ date: inv.date, amountCents: inv.amountCents ?? 0 }));
  },
  testResultMessage: (response) => `Connected — account ${response.accountId ?? 'verified'}`,
},
```

This single entry automatically:
- Populates the provider selector on the credential form
- Renders the correct input fields on the credential form
- Validates required fields before "Test Connection"
- Populates the provider panel in the project creation wizard and "Add Provider" dialog
- Renders config fields in those panels
- Drives invoice extraction for the spend charts

---

### Step 3 — Register server functions in `src/lib/providers/server.ts`

Add an entry to `SERVER_PROVIDERS`:

```ts
aws: {
  requiredCredFields: ['accessKeyId', 'secretAccessKey'],
  verify:  (creds) => verifyAwsCredentials(creds.accessKeyId, creds.secretAccessKey),
  getData: (creds, config) =>
    getAwsAggregatedData(creds.accessKeyId, creds.secretAccessKey, config.accountId),
},
```

This wires the credential API routes and the dynamic data route to your library functions.

---

### Step 4 — Add the logo and brand colours

**`src/components/shared/ProviderLogo.tsx`**

Add an entry to the `LOGOS` map:

```ts
import { SiAmazonwebservices } from 'react-icons/si';

const LOGOS = {
  // ... existing entries
  aws: {
    Icon: SiAmazonwebservices,
    iconClass: 'text-[#FF9900]',
    bgClass: 'bg-[#232F3E]',
    label: 'AWS',
  },
};
```

---

### Step 5 — Create the summary card component

Create `src/components/providers/aws/AwsSummaryCard.tsx`.

Use `VercelSummaryCard.tsx` or `AtlasSummaryCard.tsx` as a template. The card must accept:

```ts
interface AwsSummaryCardProps {
  data: AwsAggregatedData | null;
  loading: boolean;
  error: string | null;
}
```

Show skeleton placeholders while `loading`, an error alert when `error` is set, and 3–5 key metrics otherwise.

---

### Step 6 — Create the detail view component

Create `src/components/providers/aws/AwsDetailView.tsx`.

This is the full-page view shown when a user clicks a provider card. It receives the same props as the summary card but should show significantly more information — billing breakdowns, resource lists, usage stats, etc. Use `VercelDetailView.tsx` or `AtlasDetailView.tsx` as a reference.

```ts
interface AwsDetailViewProps {
  data: AwsAggregatedData | null;
  loading: boolean;
  error: string | null;
}
```

The detail page shell (`src/app/(dashboard)/projects/[id]/providers/[provider]/page.tsx`) is shared — it fetches data from the same API endpoint and renders `DETAIL_VIEWS[provider]` automatically. No route file needs to be created.

---

### Step 7 — Register both components in `src/components/providers/registry.tsx`

```ts
import { AwsSummaryCard }  from '@/components/providers/aws/AwsSummaryCard';
import { AwsDetailView }   from '@/components/providers/aws/AwsDetailView';

export const SUMMARY_CARDS: Record<string, React.ComponentType<ProviderViewProps>> = {
  // ...existing entries
  aws: AwsSummaryCard as React.ComponentType<ProviderViewProps>,
};

export const DETAIL_VIEWS: Record<string, React.ComponentType<ProviderViewProps>> = {
  // ...existing entries
  aws: AwsDetailView as React.ComponentType<ProviderViewProps>,
};
```

The project dashboard renders the summary card automatically. Clicking it navigates to the detail page, which renders the detail view automatically.

---

### Full file checklist

| File | Action |
|---|---|
| `src/lib/<provider>.ts` | **Create** — API client, verify function, aggregated data type |
| `src/lib/providers/index.ts` | Add entry to `PROVIDERS` map |
| `src/lib/providers/server.ts` | Add entry to `SERVER_PROVIDERS` map |
| `src/components/shared/ProviderLogo.tsx` | Add entry to `LOGOS` map |
| `src/components/providers/<provider>/<Provider>SummaryCard.tsx` | **Create** — dashboard card (3–5 key metrics) |
| `src/components/providers/<provider>/<Provider>DetailView.tsx` | **Create** — full detail page (rich data, tables, charts) |
| `src/components/providers/registry.tsx` | Add entries to both `SUMMARY_CARDS` and `DETAIL_VIEWS` maps |

No other files need to be touched.
