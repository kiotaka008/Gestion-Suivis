import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';
import { FolderKanban } from 'lucide-react';

interface ProjectsSummaryTableProps {
  projects?: Array<{
    id?: string | number;
    name?: string;
    status?: string;
    progress?: number;
    deadline?: string;
  }>;
}

export function ProjectsSummaryTable({ projects }: ProjectsSummaryTableProps) {
  // Sécurité : on s'assure que projects est un tableau
  const safeProjects = Array.isArray(projects) ? projects : [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Résumé des projets</CardTitle>
        <CardDescription>Détails et avancement</CardDescription>
      </CardHeader>
      <CardContent>
        {safeProjects.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
            <FolderKanban className="mb-2 h-8 w-8 opacity-20" />
            <p>Aucun projet à afficher.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 rounded-tl-lg">Nom du projet</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3">Progression</th>
                  <th className="px-4 py-3 rounded-tr-lg">Échéance</th>
                </tr>
              </thead>
              <tbody>
                {safeProjects.map((project, index) => (
                  <tr key={project.id || index} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="px-4 py-3 font-medium">{project.name || 'Sans nom'}</td>
                    <td className="px-4 py-3">{project.status || '—'}</td>
                    <td className="px-4 py-3">
                      {project.progress !== undefined ? `${project.progress}%` : '—'}
                    </td>
                    <td className="px-4 py-3">
                      {project.deadline ? new Date(project.deadline).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}