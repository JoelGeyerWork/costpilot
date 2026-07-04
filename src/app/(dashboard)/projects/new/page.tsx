import { Header } from '@/components/layout/Header';
import { ProjectForm } from '@/components/projects/ProjectForm';

export default function NewProjectPage() {
  return (
    <>
      <Header
        title="Create Project"
        description="Set up a new project and connect your cloud providers."
      />
      <div className="flex flex-1 items-center justify-center p-8">
        <ProjectForm />
      </div>
    </>
  );
}
