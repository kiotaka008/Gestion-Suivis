import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';
import { FolderKanban, ArrowRight } from 'lucide-react';
import { ROUTES } from '../../constants/routes';

interface ProjectsTableProps {
  projects?: Array<{
    id: string | number;
    name: string;
    status?: string;
    progress?: number;
  }>;
  limit?: number;
}

export function ProjectsTable({ projects, limit = 5 }: ProjectsTableProps) {
  // Sécurité : on s'assure que projects est un tableau avant de faire un slice
  const safeProjects = Array.isArray(projects) ? projects : [];
  const displayedProjects = safeProjects.slice(0, limit);

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle>Projets récents</CardTitle>
          <CardDescription>Vos derniers projets en cours</CardDescription>
        </div>
        <Link 
          to={ROUTES.PROJECTS} 
          className="text-sm font-medium text-primary hover:underline flex items-center gap-1"
        >
          Voir tout <ArrowRight className="h-4 w-4" />
        </Link>
      </CardHeader>
      <CardContent>
        {displayedProjects.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
            <FolderKanban className="mb-2 h-8 w-8 opacity-20" />
            <p>Aucun projet pour le moment.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {displayedProjects.map((project) => (
              <div key={project.id} className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0">
                <div className="flex items-center gap-3">
                  <div className="rounded-md bg-primary/10 p-2 text-primary">
                    <FolderKanban className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-medium leading-none">{project.name}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {project.status || 'Statut inconnu'}
                    </p>
                  </div>
                </div>
                {project.progress !== undefined && (
                  <div className="text-sm font-medium">
                    {project.progress}%
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}