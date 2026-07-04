import { Header } from '@/components/layout/Header';
import { CredentialForm } from '@/components/credentials/CredentialForm';

export default function NewCredentialPage() {
  return (
    <>
      <Header
        title="Add Credential"
        description="Connect a provider API token. It will be encrypted with AES-256-GCM."
      />
      <div className="flex flex-1 items-center justify-center p-8">
        <CredentialForm />
      </div>
    </>
  );
}
