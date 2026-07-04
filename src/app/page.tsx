import Link from 'next/link';
import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import {
  TrendingUp, ShieldCheck, BarChart3, Zap, ArrowRight,
  FolderKanban, Calendar, Layers, Rocket, Activity,
  DollarSign, Globe, Server, Users, Building2, Sparkles,
} from 'lucide-react';
import {
  SiVercel, SiMongodb, SiClerk, SiGooglegemini,
  SiMapbox, SiGooglecloud, SiFirebase,
} from 'react-icons/si';
import { GiBasketballBall } from 'react-icons/gi';
import { Button } from '@/components/ui/button';
import { ProviderLogo } from '@/components/shared/ProviderLogo';
import { LandingCharts } from '@/components/landing/LandingCharts';

// ─── Static data ─────────────────────────────────────────────────────────────

const PROVIDER_PILLS = [
  { label: 'Vercel',         Icon: SiVercel,         iconCls: 'text-black dark:text-white', bgCls: 'bg-white dark:bg-black border border-border' },
  { label: 'MongoDB Atlas',  Icon: SiMongodb,        iconCls: 'text-[#00ED64]',             bgCls: 'bg-[#001E2B]' },
  { label: 'Clerk',          Icon: SiClerk,          iconCls: 'text-white',                 bgCls: 'bg-[#6C47FF]' },
  { label: 'Google AI',      Icon: SiGooglegemini,   iconCls: 'text-[#1B73E8]',             bgCls: 'bg-white border border-border' },
  { label: 'Mapbox',         Icon: SiMapbox,         iconCls: 'text-white',                 bgCls: 'bg-black' },
  { label: 'Google Cloud',   Icon: SiGooglecloud,    iconCls: 'text-[#4285F4]',             bgCls: 'bg-white border border-border' },
  { label: 'Firebase',       Icon: SiFirebase,       iconCls: 'text-[#FFCA28]',             bgCls: 'bg-[#1A1A1A]' },
  { label: "Ball Don't Lie", Icon: GiBasketballBall, iconCls: 'text-[#F97316]',             bgCls: 'bg-[#111111]' },
];

const MOCK_PROJECTS = [
  {
    name: 'Startup Stack',
    description: 'Production infrastructure for our main app',
    providers: ['vercel', 'mongodb-atlas', 'clerk'],
    date: 'Jan 15, 2025',
  },
  {
    name: 'Analytics Platform',
    description: 'Data pipeline, maps, and cloud backend',
    providers: ['gcp', 'firebase', 'mapbox'],
    date: 'Feb 3, 2025',
  },
];

const features = [
  {
    icon: BarChart3,
    title: '8 Providers Supported',
    description: 'Vercel, MongoDB Atlas, Clerk, GCP, Firebase, Mapbox, Google AI, and more — all in one unified dashboard.',
  },
  {
    icon: ShieldCheck,
    title: 'Encrypted Credentials',
    description: 'API tokens stored with AES-256-GCM encryption. Your secrets never leave your infrastructure.',
  },
  {
    icon: Sparkles,
    title: 'AI Cost Assistant',
    description: 'Ask questions about your spend in plain English. Powered by Gemini with full context of your live provider data.',
  },
  {
    icon: TrendingUp,
    title: 'Cost Observability',
    description: 'Unified billing charts across providers. Spot unexpected spikes before they become a problem.',
  },
];

// ─── Page ────────────────────────────────────────────────────────────────────

export default async function LandingPage() {
  const { userId } = await auth();
  if (userId) redirect('/projects');

  return (
    <div className="min-h-screen bg-background">

      {/* Nav */}
      <nav className="border-b px-6 py-4 flex items-center justify-between max-w-6xl mx-auto">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          <span className="text-lg font-bold">CostPilot</span>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="ghost" asChild><Link href="/sign-in">Sign in</Link></Button>
          <Button asChild><Link href="/sign-up">Get started</Link></Button>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 py-20 text-center">
        <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
          {PROVIDER_PILLS.map(({ label, Icon, iconCls, bgCls }) => (
            <span key={label} className="inline-flex items-center gap-1.5 rounded-full border bg-muted/40 px-3 py-1 text-xs font-medium">
              <span className={`inline-flex items-center justify-center h-4 w-4 rounded-full shrink-0 ${bgCls}`}>
                <Icon className={`h-2.5 w-2.5 ${iconCls}`} />
              </span>
              {label}
            </span>
          ))}
        </div>

        <h1 className="text-5xl font-bold tracking-tight mb-6">
          Cloud Spend Observability<br />for Modern Teams
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
          CostPilot connects to all your cloud providers and gives you a single pane of glass for
          billing, deployments, and usage — so you can stop guessing and start optimizing.
        </p>
        <div className="flex items-center justify-center gap-4">
          <Button size="lg" asChild>
            <Link href="/sign-up">Start for free <ArrowRight className="h-4 w-4 ml-2" /></Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/sign-in">Sign in</Link>
          </Button>
        </div>
      </section>

      {/* Mock dashboard preview */}
      <section className="max-w-6xl mx-auto px-6 pb-24 space-y-10">
        <div className="text-center">
          <h2 className="text-3xl font-bold">See it in action</h2>
          <p className="text-muted-foreground mt-2">A live look at what your dashboard feels like</p>
        </div>

        {/* Projects */}
        <div>
          <SectionLabel>Your Projects</SectionLabel>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {MOCK_PROJECTS.map((p) => (
              <div key={p.name} className="rounded-xl border bg-card text-card-foreground shadow-sm">
                <div className="px-6 pt-6 pb-3">
                  <div className="flex items-start gap-3">
                    <div className="rounded-md bg-muted p-2 mt-0.5 shrink-0">
                      <FolderKanban className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{p.name}</p>
                      <p className="text-sm text-muted-foreground mt-0.5 line-clamp-1">{p.description}</p>
                    </div>
                  </div>
                </div>
                <div className="px-6 pb-5 space-y-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    {p.providers.map((id) => <ProviderLogo key={id} provider={id} size="sm" />)}
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Layers className="h-3 w-3" /> {p.providers.length} providers</span>
                    <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {p.date}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Billing charts */}
        <div>
          <SectionLabel>Billing Overview</SectionLabel>
          <LandingCharts />
        </div>

        {/* Provider summary cards */}
        <div>
          <SectionLabel>Provider Overview</SectionLabel>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

            {/* Vercel */}
            <div className="rounded-xl border bg-card shadow-sm">
              <div className="px-6 pt-5 pb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ProviderLogo provider="vercel" size="sm" />
                  <span className="font-semibold text-sm">Vercel</span>
                </div>
                <span className="text-xs bg-secondary text-secondary-foreground rounded-full px-2 py-0.5">Pro</span>
              </div>
              <div className="px-6 pb-5 grid grid-cols-4 gap-3">
                <MockStat icon={Globe}      label="Projects"    value="6" />
                <MockStat icon={Rocket}     label="Deployments" value="47/52" />
                <MockStat icon={Activity}   label="Bandwidth"   value="2.3 GB" />
                <MockStat icon={DollarSign} label="Invoice"     value="$42.50" />
              </div>
            </div>

            {/* Atlas */}
            <div className="rounded-xl border bg-card shadow-sm">
              <div className="px-6 pt-5 pb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ProviderLogo provider="mongodb-atlas" size="sm" />
                  <span className="font-semibold text-sm">MongoDB Atlas</span>
                </div>
                <span className="text-xs bg-secondary text-secondary-foreground rounded-full px-2 py-0.5">M10</span>
              </div>
              <div className="px-6 pb-5 grid grid-cols-4 gap-3">
                <MockStat icon={Building2}  label="Projects" value="2" />
                <MockStat icon={Server}     label="Clusters" value="2/3" sub="active" />
                <MockStat icon={DollarSign} label="Invoice"  value="$89.00" />
                <MockStat icon={Activity}   label="State"    value="IDLE" />
              </div>
            </div>

            {/* Clerk */}
            <div className="rounded-xl border bg-card shadow-sm">
              <div className="px-6 pt-5 pb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ProviderLogo provider="clerk" size="sm" />
                  <span className="font-semibold text-sm">Clerk</span>
                </div>
              </div>
              <div className="px-6 pb-5 grid grid-cols-4 gap-3">
                <MockStat icon={Users}      label="Total users"  value="1,247" />
                <MockStat icon={Activity}   label="Active (30d)" value="1,173" />
                <MockStat icon={Building2}  label="Orgs"         value="3" />
                <MockStat icon={TrendingUp} label="Activity"     value="94%" />
              </div>
            </div>

            {/* GCP */}
            <div className="rounded-xl border bg-card shadow-sm">
              <div className="px-6 pt-5 pb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ProviderLogo provider="gcp" size="sm" />
                  <span className="font-semibold text-sm">Google Cloud</span>
                </div>
              </div>
              <div className="px-6 pb-5 grid grid-cols-4 gap-3">
                <MockStat icon={Building2}  label="Accounts" value="1" />
                <MockStat icon={Globe}      label="Projects" value="4" />
                <MockStat icon={BarChart3}  label="Budgets"  value="2" />
                <MockStat icon={DollarSign} label="Budgeted" value="$340" />
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-6 pb-24">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold">Everything you need</h2>
          <p className="text-muted-foreground mt-2">Simple, powerful cloud cost monitoring</p>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, description }) => (
            <div key={title} className="rounded-xl border bg-card p-6 space-y-3">
              <div className="rounded-md bg-primary/10 p-2 w-fit">
                <Icon className="h-5 w-5 text-primary" />
              </div>
              <h3 className="font-semibold">{title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="border-t bg-muted/30 py-20 text-center px-6">
        <h2 className="text-3xl font-bold mb-4">Ready to take control of your cloud costs?</h2>
        <p className="text-muted-foreground mb-8 max-w-md mx-auto">
          Connect your first provider in minutes. No credit card required.
        </p>
        <Button size="lg" asChild>
          <Link href="/sign-up">
            Create your free account <ArrowRight className="h-4 w-4 ml-2" />
          </Link>
        </Button>
      </section>

      <footer className="border-t py-8 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} CostPilot. Built with Next.js, Clerk, and MongoDB.
      </footer>
    </div>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">
      {children}
    </h3>
  );
}

function MockStat({ icon: Icon, label, value, sub }: {
  icon: React.ElementType; label: string; value: string; sub?: string;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center gap-1 text-xs text-muted-foreground">
        <Icon className="h-3 w-3" />{label}
      </div>
      <span className="text-base font-semibold leading-tight">{value}</span>
      {sub && <span className="text-xs text-muted-foreground capitalize">{sub}</span>}
    </div>
  );
}
