'use client';

import { useEffect, useState, use, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/layout/Header';
import { ProjectSpendCharts, type ProviderSpendEntry } from '@/components/projects/ProjectSpendCharts';
import { SUMMARY_CARDS } from '@/components/providers/registry';
import { EmptyState } from '@/components/shared/EmptyState';
import { AddProviderDialog } from '@/components/projects/AddProviderDialog';
import { CardSkeleton } from '@/components/shared/LoadingSkeleton';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Trash2, Layers, Plus, X, Sparkles } from 'lucide-react';
import { providerLabel } from '@/components/shared/ProviderLogo';
import { toast } from 'sonner';
import { ProjectChatPanel } from '@/components/projects/ProjectChatPanel';

interface Provider {
  type: string;
  enabled: boolean;
  credentialId: string;
  config: Record<string, string | undefined>;
}

interface Project {
  _id: string;
  name: string;
  description?: string;
  providers: Provider[];
  createdAt: string;
}

interface ProviderState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

export default function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router  = useRouter();

  const [project, setProject]               = useState<Project | null>(null);
  const [projectLoading, setProjectLoading] = useState(true);
  const [showDelete, setShowDelete]           = useState(false);
  const [showChat, setShowChat]               = useState(false);
  const [deleting, setDeleting]               = useState(false);
  const [showAddProvider, setShowAddProvider] = useState(false);
  const [providerToRemove, setProviderToRemove] = useState<string | null>(null);
  const [removingProvider, setRemovingProvider] = useState(false);

  const [states, setStates] = useState<Record<string, ProviderState<unknown>>>({});
  const fetchedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    fetch(`/api/projects/${id}`)
      .then((r) => { if (!r.ok) throw new Error('Not found'); return r.json(); })
      .then((d) => setProject(d.project))
      .catch(() => toast.error('Project not found'))
      .finally(() => setProjectLoading(false));
  }, [id]);

  const fetchProvider = useCallback(async (type: string) => {
    setStates((prev) => ({ ...prev, [type]: { data: null, loading: true, error: null } }));
    try {
      const res = await fetch(`/api/projects/${id}/providers/${type}/data`);
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'Failed'); }
      const json = await res.json();
      setStates((prev) => ({ ...prev, [type]: { data: json.data, loading: false, error: null } }));
    } catch (err) {
      setStates((prev) => ({ ...prev, [type]: { data: null, loading: false, error: String(err) } }));
    }
  }, [id]);

  useEffect(() => {
    if (!project) return;
    for (const p of project.providers) {
      if (p.enabled && !fetchedRef.current.has(p.type)) {
        fetchedRef.current.add(p.type);
        fetchProvider(p.type);
      }
    }
  }, [project, fetchProvider]);

  async function handleRemoveProvider() {
    if (!providerToRemove) return;
    setRemovingProvider(true);
    try {
      const res = await fetch(`/api/projects/${id}/providers`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: providerToRemove }),
      });
      if (!res.ok) throw new Error('Failed to remove provider');
      const data = await res.json();
      setProject((prev) => prev ? { ...prev, providers: data.project.providers } : prev);
      setStates((prev) => { const n = { ...prev }; delete n[providerToRemove]; return n; });
      fetchedRef.current.delete(providerToRemove);
      toast.success(`${providerLabel(providerToRemove)} removed`);
    } catch {
      toast.error('Failed to remove provider');
    } finally {
      setRemovingProvider(false);
      setProviderToRemove(null);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/projects/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      toast.success('Project deleted');
      router.push('/projects');
    } catch {
      toast.error('Failed to delete project');
      setDeleting(false);
      setShowDelete(false);
    }
  }

  const enabledProviders = project?.providers.filter((p) => p.enabled) ?? [];
  const hasAny = enabledProviders.length > 0;

  const spendEntries: ProviderSpendEntry[] = enabledProviders.map((p) => ({
    provider: p.type,
    data:     states[p.type]?.data ?? null,
    loading:  states[p.type]?.loading ?? false,
  }));

  return (
    <>
      <Header title={project?.name ?? 'Project'} description={project?.description}>
        {project && (
          <>
            <Button variant="outline" size="sm" onClick={() => setShowAddProvider(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Provider
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowChat((v) => !v)}>
              <Sparkles className="h-4 w-4 mr-2" />
              {showChat ? 'Close AI' : 'Ask AI'}
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowDelete(true)}>
              <Trash2 className="h-4 w-4 mr-2 text-destructive" />
              Delete
            </Button>
          </>
        )}
      </Header>

      <div className="p-8">
        {projectLoading ? (
          <div className="space-y-4"><CardSkeleton /><CardSkeleton /></div>
        ) : !project ? (
          <EmptyState icon={Layers} title="Project not found" />
        ) : !hasAny ? (
          <EmptyState
            icon={Layers}
            title="No providers connected"
            description="Edit this project to connect a cloud provider and start tracking spend."
          />
        ) : (
          <div className="flex gap-6 items-start">
            {/* Main content */}
            <div className="min-w-0 flex-1 space-y-6">
              <ProjectSpendCharts entries={spendEntries} />

              <div className={`grid grid-cols-1 gap-4 ${showChat ? 'xl:grid-cols-2' : 'lg:grid-cols-2'}`}>
                {enabledProviders.map((p) => {
                  const SummaryCard = SUMMARY_CARDS[p.type];
                  if (!SummaryCard) return null;
                  const s = states[p.type] ?? { data: null, loading: false, error: null };
                  return (
                    <div
                      key={p.type}
                      className="relative group cursor-pointer h-full [&>*]:h-full"
                      onClick={() => router.push(`/projects/${id}/providers/${p.type}`)}
                    >
                      <SummaryCard
                        data={s.data}
                        loading={s.loading}
                        error={s.error}
                      />
                      <button
                        onClick={(e) => { e.stopPropagation(); setProviderToRemove(p.type); }}
                        className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                        title={`Remove ${providerLabel(p.type)}`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Inline chat panel — expands to the right */}
            <div
              className={`shrink-0 transition-all duration-300 overflow-hidden ${showChat ? 'w-[400px]' : 'w-0'}`}
            >
              <div className="w-[400px]">
                <ProjectChatPanel
                  open={showChat}
                  onClose={() => setShowChat(false)}
                  context={{
                    projectId:          id,
                    projectName:        project.name,
                    projectDescription: project.description,
                    providerData:       Object.fromEntries(
                      enabledProviders.map((p) => [p.type, states[p.type]?.data ?? null]),
                    ),
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {project && (
        <AddProviderDialog
          open={showAddProvider}
          onOpenChange={setShowAddProvider}
          projectId={id}
          existingProviders={project.providers}
          onAdded={(updated) => setProject((prev) => prev ? { ...prev, providers: updated.providers } : prev)}
        />
      )}

      <Dialog open={!!providerToRemove} onOpenChange={(open) => { if (!open) setProviderToRemove(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove Provider</DialogTitle>
            <DialogDescription>
              Remove <strong>{providerLabel(providerToRemove ?? '')}</strong> from this project?
              The credential is not deleted — you can re-add this provider later.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setProviderToRemove(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleRemoveProvider} disabled={removingProvider}>
              {removingProvider ? 'Removing…' : 'Remove'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showDelete} onOpenChange={setShowDelete}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Project</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &quot;{project?.name}&quot;? This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDelete(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Deleting…' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
