'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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

interface Provider {
  type: string;
  enabled: boolean;
  credentialId: string;
  config: Record<string, string | undefined>;
}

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

interface AddProviderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  existingProviders: Provider[];
  onAdded: (updatedProject: { providers: Provider[] }) => void;
}

export function AddProviderDialog({
  open,
  onOpenChange,
  projectId,
  existingProviders,
  onAdded,
}: AddProviderDialogProps) {
  const router = useRouter();

  const [credentials, setCredentials]               = useState<Credential[]>([]);
  const [loadingCredentials, setLoadingCredentials] = useState(false);
  const [expandedProvider, setExpandedProvider]     = useState<string | null>(null);
  const [configs, setConfigs]                       = useState<ProviderConfigs>({});
  const [saving, setSaving]                         = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoadingCredentials(true);
    fetch('/api/credentials')
      .then((r) => r.json())
      .then((d) => setCredentials(d.credentials ?? []))
      .catch(() => toast.error('Failed to load credentials'))
      .finally(() => setLoadingCredentials(false));
  }, [open]);

  useEffect(() => {
    if (!open) {
      setExpandedProvider(null);
      setConfigs({});
    }
  }, [open]);

  const existingTypes = new Set(existingProviders.map((p) => p.type));
  const availableProviders = PROVIDER_LIST.filter((p) => !existingTypes.has(p.id));

  function updateConfig(providerId: string, key: string, value: string) {
    setConfigs((prev) => ({
      ...prev,
      [providerId]: { ...(prev[providerId] ?? {}), [key]: value },
    }));
  }

  function toggleProvider(id: string) {
    if (!PROVIDERS[id]?.available) return;
    setExpandedProvider((prev) => (prev === id ? null : id));
  }

  async function handleAdd(providerId: string) {
    const c = configs[providerId] ?? {};
    const { credentialId, ...configRest } = c;
    if (!credentialId) return toast.error('Please select a credential');

    const config = Object.fromEntries(
      Object.entries(configRest).filter(([, v]) => v !== '')
    );

    setSaving(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/providers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: providerId, credentialId, config }),
      });
      if (!res.ok) {
        const e = await res.json();
        throw new Error(e.error || 'Failed to add provider');
      }
      const data = await res.json();
      toast.success(`${PROVIDERS[providerId]?.label} provider added`);
      onAdded(data.project);
      onOpenChange(false);
    } catch (err) {
      toast.error(String(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md flex flex-col max-h-[85vh]">
        <DialogHeader className="shrink-0">
          <DialogTitle>Add Provider</DialogTitle>
          <DialogDescription>
            Connect a cloud provider to this project to start tracking spend.
          </DialogDescription>
        </DialogHeader>

        {availableProviders.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            All available providers are already connected.
          </p>
        ) : (
          <div className="overflow-y-auto flex-1 space-y-3 pr-1">
            {availableProviders.map((provider) => {
              const isExpanded = expandedProvider === provider.id;
              const compatibleIds = new Set([provider.id, ...(provider.compatibleWith ?? [])]);
              const providerCreds = credentials.filter((c) => compatibleIds.has(c.provider));

              return (
                <div
                  key={provider.id}
                  className={cn(
                    'rounded-lg border transition-colors',
                    !provider.available && 'opacity-50',
                  )}
                >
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
                          {!provider.available && (
                            <Badge variant="secondary" className="text-xs py-0">Coming soon</Badge>
                          )}
                        </div>
                        <span className="text-xs text-muted-foreground line-clamp-1">{provider.description}</span>
                      </div>
                    </div>
                    {provider.available && (
                      <ChevronDown className={cn('h-4 w-4 text-muted-foreground transition-transform duration-200', isExpanded && 'rotate-180')} />
                    )}
                  </button>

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
                              onAddNew={() => { onOpenChange(false); router.push('/credentials/new'); }}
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
                            disabled={saving || !configs[provider.id]?.credentialId}
                            onClick={() => handleAdd(provider.id)}
                          >
                            {saving
                              ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                              : <Check className="h-3.5 w-3.5 mr-1.5" />
                            }
                            Add {provider.label}
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
