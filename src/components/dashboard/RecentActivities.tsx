import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';
import { Activity, ArrowRight } from 'lucide-react';
import { ROUTES } from '../../constants/routes';

interface RecentActivitiesProps {
  activities?: Array<{
    id: string | number;
    title: string;
    projectName?: string;
    date?: string;
    status?: string;
  }>;
}

export function RecentActivities({ activities }: RecentActivitiesProps) {
  const safeActivities = activities || [];

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle>Activités récentes</CardTitle>
          <CardDescription>Dernières mises à jour de vos projets</CardDescription>
        </div>
        <Link 
          to={ROUTES.ACTIVITIES} 
          className="text-sm font-medium text-primary hover:underline flex items-center gap-1"
        >
          Voir tout <ArrowRight className="h-4 w-4" />
        </Link>
      </CardHeader>
      <CardContent>
        {safeActivities.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
            <Activity className="mb-2 h-8 w-8 opacity-20" />
            <p>Aucune activité récente.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {safeActivities.map((activity) => (
              <div key={activity.id} className="flex items-start gap-3">
                <div className="mt-0.5 rounded-full bg-primary/10 p-1.5 text-primary">
                  <Activity className="h-4 w-4" />
                </div>
                <div className="flex-1 space-y-1">
                  <p className="text-sm font-medium leading-none">
                    {activity.title}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {activity.projectName && `${activity.projectName} • `}
                    {activity.date ? new Date(activity.date).toLocaleDateString() : 'Date inconnue'}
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