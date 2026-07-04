'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { ProviderLogo } from '@/components/shared/ProviderLogo';
import { PROVIDERS, PROVIDER_LIST } from '@/lib/providers/index';
import { toast } from 'sonner';

interface TestResult { valid: boolean; message: string }

const AVAILABLE_PROVIDERS = PROVIDER_LIST.filter((p) => p.available);

export function CredentialForm() {
  const router = useRouter();
  const [name, setName]         = useState('');
  const [provider, setProvider] = useState(AVAILABLE_PROVIDERS[0]?.id ?? 'vercel');
  const [creds, setCreds]       = useState<Record<string, string>>({});

  const [testing, setTesting]       = useState(false);
  const [saving, setSaving]         = useState(false);
  const [testResult, setTestResult] = useState<TestResult | null>(null);

  function clearFields() {
    setCreds({});
    setTestResult(null);
  }

  function canTest() {
    const def = PROVIDERS[provider];
    if (!def) return false;
    return def.credentialFields
      .filter((f) => f.required)
      .every((f) => !!creds[f.key]?.trim());
  }

  async function handleTest() {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/credentials/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, ...creds }),
      });
      const data = await res.json();

      if (data.valid) {
        const msg = PROVIDERS[provider].testResultMessage(data as Record<string, unknown>);
        setTestResult({ valid: true, message: msg });
      } else {
        setTestResult({ valid: false, message: data.error ?? 'Authentication failed' });
      }
    } catch {
      setTestResult({ valid: false, message: 'Connection failed' });
    } finally {
      setTesting(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name) return toast.error('Name is required');
    if (!canTest()) return toast.error('Fill in the credential fields');
    setSaving(true);
    try {
      const res = await fetch('/api/credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, provider, ...creds }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to save');
      }
      toast.success('Credential saved');
      router.push('/credentials');
    } catch (err) {
      toast.error(String(err));
    } finally {
      setSaving(false);
    }
  }

  const def = PROVIDERS[provider];

  return (
    <Card className="w-full max-w-lg">
      <CardHeader>
        <CardTitle>Add Credential</CardTitle>
        <CardDescription>{def?.description}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">

          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="name">Credential Name</Label>
            <Input
              id="name"
              placeholder="My Production Account"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </div>

          {/* Provider selector */}
          <div className="space-y-2">
            <Label>Provider</Label>
            <Select
              value={provider}
              onValueChange={(v) => { setProvider(v); clearFields(); }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {AVAILABLE_PROVIDERS.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    <div className="flex items-center gap-2">
                      <ProviderLogo provider={p.id} size="sm" />
                      {p.label}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Separator />

          {/* Dynamic credential fields */}
          {def?.credentialFields.map((field) => (
            <div key={field.key} className="space-y-2">
              <Label htmlFor={field.key}>
                {field.label}
                {!field.required && (
                  <span className="text-muted-foreground font-normal"> (optional)</span>
                )}
              </Label>
              {field.type === 'textarea' ? (
                <Textarea
                  id={field.key}
                  placeholder={field.placeholder}
                  value={creds[field.key] ?? ''}
                  rows={6}
                  className="font-mono text-xs"
                  onChange={(e) => {
                    setCreds((prev) => ({ ...prev, [field.key]: e.target.value }));
                    setTestResult(null);
                  }}
                />
              ) : (
                <Input
                  id={field.key}
                  type={field.type ?? 'text'}
                  placeholder={field.placeholder}
                  value={creds[field.key] ?? ''}
                  onChange={(e) => {
                    setCreds((prev) => ({ ...prev, [field.key]: e.target.value }));
                    setTestResult(null);
                  }}
                />
              )}
              {field.hint && (
                <p className="text-xs text-muted-foreground">{field.hint}</p>
              )}
            </div>
          ))}

          {/* Test result */}
          {testResult && (
            <Alert variant={testResult.valid ? 'default' : 'destructive'}>
              {testResult.valid
                ? <CheckCircle className="h-4 w-4 text-green-600" />
                : <AlertCircle className="h-4 w-4" />}
              <AlertDescription>{testResult.message}</AlertDescription>
            </Alert>
          )}

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={handleTest} disabled={testing || !canTest()}>
              {testing && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Test Connection
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Save Credential
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
