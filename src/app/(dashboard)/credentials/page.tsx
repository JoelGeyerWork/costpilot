'use client';

import { useEffect, useState } from 'react';
import { Header } from '@/components/layout/Header';
import { CredentialCard } from '@/components/credentials/CredentialCard';
import { EmptyState } from '@/components/shared/EmptyState';
import { CardSkeleton } from '@/components/shared/LoadingSkeleton';
import { Button } from '@/components/ui/button';
import { KeyRound, Plus } from 'lucide-react';
import Link from 'next/link';

interface Credential {
  _id: string;
  name: string;
  provider: string;
  createdAt: string;
}

export default function CredentialsPage() {
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/credentials')
      .then((r) => r.json())
      .then((d) => setCredentials(d.credentials ?? []))
      .finally(() => setLoading(false));
  }, []);

  function handleDeleted(id: string) {
    setCredentials((prev) => prev.filter((c) => c._id !== id));
  }

  return (
    <>
      <Header
        title="Credentials"
        description="Manage your provider API credentials. Tokens are encrypted at rest."
      >
        <Button asChild>
          <Link href="/credentials/new">
            <Plus className="h-4 w-4 mr-2" />
            Add Credential
          </Link>
        </Button>
      </Header>

      <div className="p-8">
        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => <CardSkeleton key={i} />)}
          </div>
        ) : credentials.length === 0 ? (
          <EmptyState
            icon={KeyRound}
            title="No credentials yet"
            description="Add an API token to start connecting cloud providers."
          >
            <Button asChild>
              <Link href="/credentials/new">
                <Plus className="h-4 w-4 mr-2" />
                Add your first credential
              </Link>
            </Button>
          </EmptyState>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {credentials.map((c) => (
              <CredentialCard key={c._id} credential={c} onDeleted={handleDeleted} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
