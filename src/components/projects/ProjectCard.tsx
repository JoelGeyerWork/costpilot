'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { FolderKanban, Calendar, Layers, Trash2 } from 'lucide-react';
import { ProviderLogo } from '@/components/shared/ProviderLogo';
import { toast } from 'sonner';

interface Provider {
  type: string;
  enabled: boolean;
}

interface Project {
  _id: string;
  name: string;
  description?: string;
  providers: Provider[];
  createdAt: string;
}

interface ProjectCardProps {
  project: Project;
  onDeleted: (id: string) => void;
}

export function ProjectCard({ project, onDeleted }: ProjectCardProps) {
  const [showConfirm, setShowConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const enabledCount = project.providers.filter((p) => p.enabled).length;

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/projects/${project._id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      onDeleted(project._id);
      toast.success('Project deleted');
    } catch {
      toast.error('Failed to delete project');
    } finally {
      setDeleting(false);
      setShowConfirm(false);
    }
  }

  return (
    <>
      <Card className="hover:border-primary/50 transition-colors h-full group relative">
        {/* Delete button — sits on top, outside the Link */}
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-3 right-3 z-10 h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive hover:bg-destructive/10"
          onClick={(e) => { e.preventDefault(); setShowConfirm(true); }}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>

        {/* Clickable area */}
        <Link href={`/projects/${project._id}`} className="block h-full">
          <CardHeader className="pb-3">
            <div className="flex items-start gap-3 pr-8">
              <div className="rounded-md bg-muted p-2 mt-0.5">
                <FolderKanban className="h-4 w-4 text-muted-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold truncate">{project.name}</h3>
                {project.description && (
                  <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{project.description}</p>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              {project.providers.map((p, i) => (
                <ProviderLogo key={i} provider={p.type} size="sm" />
              ))}
              {project.providers.length === 0 && (
                <span className="text-xs text-muted-foreground">No providers</span>
              )}
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                <Layers className="h-3 w-3" />
                {enabledCount} provider{enabledCount !== 1 ? 's' : ''}
              </div>
              <div className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {new Date(project.createdAt).toLocaleDateString()}
              </div>
            </div>
          </CardContent>
        </Link>
      </Card>

      <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Project</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &quot;{project.name}&quot;? This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirm(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Deleting…' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
