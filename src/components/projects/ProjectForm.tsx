'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Loader2, Plus, ChevronDown, Check } from 'lucide-react';
import { ProviderLogo } from '@/components/shared/ProviderLogo';
import { PROVIDER_LIST, PROVIDERS } from '@/lib/providers/index';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface Credential {
  _id: string;
  name: string;
  provider: string;
}

// configs[providerId][fieldKey] = value; 'credentialId' is stored under this key too
type ProviderConfigs = Record<string, Record<string, string>>;

function CredentialPicker({
  label,
  credentials,
  loading,
  value,
  onChange,
  onAddNew,
}: {
  label: string;
  credentials: Credential[];
  loading: boolean;
  value: string;
  onChange: (v: string) => void;
  onAddNew: () => void;
}) {
  if (loading)
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading…
      </div>
    );
  if (credentials.length === 0)
    return (
      <div className="rounded-md border border-dashed p-3 text-center">
        <p className="text-sm text-muted-foreground">No compatible credentials yet.</p>
        <Button type="button" variant="link" size="sm" className="mt-1 h-auto p-0" onClick={onAddNew}>
          <Plus className="h-3 w-3 mr-1" /> Add a credential first
        </Button>
      </div>
    );
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger><SelectValue placeholder="Select a credential" /></SelectTrigger>
      <SelectContent>
        {credentials.map((c) => <SelectItem key={c._id} value={c._id}>{c.name}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

export function ProjectForm() {
  const router = useRouter();
  const [step, setStep]               = useState<1 | 2>(1);
  const [name, setName]               = useState('');
  const [description, setDescription] = useState('');

  const [expandedProvider, setExpandedProvider]       = useState<string | null>(null);
  const [configuredProviders, setConfiguredProviders] = useState<Set<string>>(new Set());
  const [configs, setConfigs]                         = useState<ProviderConfigs>({});

  const [credentials, setCredentials]               = useState<Credential[]>([]);
  const [loadingCredentials, setLoadingCredentials] = useState(false);
  const [saving, setSaving]                         = useState(false);

  useEffect(() => {
    setLoadingCredentials(true);
    fetch('/api/credentials')
      .then((r) => r.json())
      .then((d) => setCredentials(d.credentials ?? []))
      .catch(() => toast.error('Failed to load credentials'))
      .finally(() => setLoadingCredentials(false));
  }, []);

  function updateConfig(providerId: string, key: string, value: string) {
    setConfigs((prev) => ({
      ...prev,
      [providerId]: { ...(prev[providerId] ?? {}), [key]: value },
    }));
  }

  function handleStep1(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return toast.error('Project name is required');
    setStep(2);
  }

  function toggleProvider(id: string) {
    if (!PROVIDERS[id]?.available) return;
    setExpandedProvider((prev) => (prev === id ? null : id));
  }

  function addProvider(id: string) {
    const credId = configs[id]?.credentialId;
    if (!credId) return toast.error('Please select a credential');
    setConfiguredProviders((prev) => new Set(prev).add(id));
    setExpandedProvider(null);
    toast.success(`${PROVIDERS[id]?.label} provider added`);
  }

  function removeProvider(id: string) {
    setConfiguredProviders((prev) => { const n = new Set(prev); n.delete(id); return n; });
    setConfigs((prev) => { const n = { ...prev }; delete n[id]; return n; });
  }

  async function handleSubmit() {
    setSaving(true);
    try {
      const providers = [];

      for (const id of configuredProviders) {
        const c = configs[id] ?? {};
        const { credentialId, ...configRest } = c;
        if (!credentialId) continue;
        const config = Object.fromEntries(
          Object.entries(configRest).filter(([, v]) => v !== '')
        );
        providers.push({ type: id, credentialId, config, enabled: true });
      }

      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description, providers }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'Failed to create'); }
      const data = await res.json();
      toast.success('Project created');
      router.push(`/projects/${data.project._id}`);
    } catch (err) {
      toast.error(String(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="w-full max-w-xl">
      <CardHeader className="pb-4">
        {/* Step indicator */}
        <div className="flex items-center gap-2 mb-3">
          {(['Details', 'Providers'] as const).map((label, i) => {
            const s = i + 1;
            return (
              <div key={s} className="flex items-center gap-2">
                <div className={cn(
                  'w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium transition-colors',
                  step === s ? 'bg-primary text-primary-foreground' :
                  step > s   ? 'bg-green-500 text-white' : 'bg-muted text-muted-foreground'
                )}>
                  {step > s ? <Check className="h-3.5 w-3.5" /> : s}
                </div>
                <span className={cn('text-sm', step === s ? 'font-medium' : 'text-muted-foreground')}>{label}</span>
                {s < 2 && <div className="w-12 h-px bg-border mx-1" />}
              </div>
            );
          })}
        </div>
        <CardTitle className="text-lg">{step === 1 ? 'Project Details' : 'Add Providers'}</CardTitle>
        <CardDescription>
          {step === 1
            ? 'Give your project a name and optional description.'
            : 'Connect cloud providers to monitor. You can add or change these later.'}
        </CardDescription>
      </CardHeader>

      <CardContent>
        {/* ── Step 1 ── */}
        {step === 1 && (
          <form onSubmit={handleStep1} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Project Name</Label>
              <Input id="name" placeholder="My Production Stack" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
            </div>
            <div className="space-y-2">
              <Label htmlFor="desc">Description <span className="text-muted-foreground font-normal">(optional)</span></Label>
              <Textarea id="desc" placeholder="Monitoring our production environment…" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <Button type="submit" className="w-full">Continue</Button>
          </form>
        )}

        {/* ── Step 2 ── */}
        {step === 2 && (
          <div className="space-y-3">
            {PROVIDER_LIST.map((provider) => {
              const isConfigured = configuredProviders.has(provider.id);
              const isExpanded   = expandedProvider === provider.id;
              const compatibleIds = new Set([provider.id, ...(provider.compatibleWith ?? [])]);
              const providerCreds = credentials.filter((c) => compatibleIds.has(c.provider));

              return (
                <div
                  key={provider.id}
                  className={cn(
                    'rounded-lg border transition-colors',
                    !provider.available && 'opacity-50',
                    isConfigured && 'border-green-500/60 bg-green-50/40 dark:bg-green-950/20',
                  )}
                >
                  {/* Header */}
                  <button
                    type="button"
                    disabled={!provider.available}
                    onClick={() => toggleProvider(provider.id)}
                    className="w-full flex items-center justify-between px-4 py-3 text-left"
                  >
                    <div className="flex items-center gap-3">
                      <ProviderLogo provider={provider.id} size="md" />
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm">{provider.label}</span>
                          {isConfigured && (
                            <Badge variant="outline" className="text-xs border-green-500 text-green-600 py-0">
                              <Check className="h-3 w-3 mr-1" />Connected
                            </Badge>
                          )}
                          {!provider.available && (
                            <Badge variant="secondary" className="text-xs py-0">Coming soon</Badge>
                          )}
                        </div>
                        <span className="text-xs text-muted-foreground">{provider.description}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {isConfigured && (
                        <span
                          role="button" tabIndex={0}
                          className="text-xs text-muted-foreground hover:text-destructive px-2 py-1 rounded hover:bg-destructive/10 transition-colors"
                          onClick={(e) => { e.stopPropagation(); removeProvider(provider.id); }}
                          onKeyDown={(e) => e.key === 'Enter' && removeProvider(provider.id)}
                        >
                          Remove
                        </span>
                      )}
                      {provider.available && (
                        <ChevronDown className={cn('h-4 w-4 text-muted-foreground transition-transform duration-200', isExpanded && 'rotate-180')} />
                      )}
                    </div>
                  </button>

                  {/* Config panel */}
                  {provider.available && (
                    <div className={cn('grid transition-[grid-template-rows] duration-200 ease-in-out', isExpanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
                      <div className="overflow-hidden">
                        <div className="px-4 pb-4 space-y-3 border-t pt-3">
                          {/* Credential picker */}
                          <div className="space-y-2">
                            <Label>Credential</Label>
                            <CredentialPicker
                              label={provider.label}
                              credentials={providerCreds}
                              loading={loadingCredentials}
                              value={configs[provider.id]?.credentialId ?? ''}
                              onChange={(v) => updateConfig(provider.id, 'credentialId', v)}
                              onAddNew={() => router.push('/credentials/new')}
                            />
                          </div>

                          {/* Dynamic config fields */}
                          {PROVIDERS[provider.id]?.configFields.length > 0 && (
                            <>
                              <Separator />
                              <div className="grid grid-cols-2 gap-3">
                                {PROVIDERS[provider.id].configFields.map((field) => (
                                  <div key={field.key} className="space-y-1.5">
                                    <Label className="text-xs">
                                      {field.label}
                                      {field.optional && <span className="text-muted-foreground"> (optional)</span>}
                                    </Label>
                                    <Input
                                      placeholder={field.placeholder}
                                      className="h-8 text-sm"
                                      value={configs[provider.id]?.[field.key] ?? ''}
                                      onChange={(e) => updateConfig(provider.id, field.key, e.target.value)}
                                    />
                                  </div>
                                ))}
                              </div>
                            </>
                          )}

                          <Button
                            type="button"
                            size="sm"
                            className="w-full"
                            disabled={!configs[provider.id]?.credentialId}
                            onClick={() => addProvider(provider.id)}
                          >
                            <Check className="h-3.5 w-3.5 mr-1.5" />
                            Add {provider.label}
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setStep(1)}>Back</Button>
              <Button type="button" className="flex-1" disabled={saving} onClick={handleSubmit}>
                {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Create Project
              </Button>
            </div>

            {configuredProviders.size === 0 && (
              <p className="text-center text-xs text-muted-foreground">
                No providers selected — you can add them from the project page later.
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
