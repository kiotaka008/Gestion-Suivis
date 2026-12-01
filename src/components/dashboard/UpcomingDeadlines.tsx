import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';
import { Calendar, ArrowRight, AlertCircle } from 'lucide-react';
import { ROUTES } from '../../constants/routes';

interface UpcomingDeadlinesProps {
  projects?: Array<{
    id: string | number;
    name: string;
    deadline?: string;
  }>;
}

export function UpcomingDeadlines({ projects }: UpcomingDeadlinesProps) {
  // Sécurité : si projects n'est pas un tableau, on le remplace par un tableau vide
  const safeProjects = Array.isArray(projects) ? projects : [];

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle>Échéances à venir</CardTitle>
          <CardDescription>Projets arrivant à terme</CardDescription>
        </div>
        <Link 
          to={ROUTES.PROJECTS} 
          className="text-sm font-medium text-primary hover:underline flex items-center gap-1"
        >
          Voir tout <ArrowRight className="h-4 w-4" />
        </Link>
      </CardHeader>
      <CardContent>
        {safeProjects.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
            <Calendar className="mb-2 h-8 w-8 opacity-20" />
            <p>Aucune échéance à venir.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {safeProjects.map((project) => (
              <div key={project.id} className="flex items-start gap-3">
                <div className="mt-0.5 rounded-full bg-warning/10 p-1.5 text-warning">
                  <AlertCircle className="h-4 w-4" />
                </div>
                <div className="flex-1 space-y-1">
                  <p className="text-sm font-medium leading-none">
                    {project.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Échéance : {project.deadline ? new Date(project.deadline).toLocaleDateString() : 'Non définie'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}