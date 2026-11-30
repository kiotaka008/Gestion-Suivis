import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';
import { Alert } from '../ui/Alert';
import { Spinner } from '../ui/Spinner';
import { Switch } from '../ui/Switch';
import { userService } from '../../services/userService';
import { messageErreur } from '../../hooks/useChargement';
import type { NotificationPreferences } from '../../types/models';

const PREFERENCES: { id: keyof NotificationPreferences; label: string; description: string }[] = [
  {
    id: 'project',
    label: 'Projets',
    description: 'Ajout à un projet, projet confié, changement de chef de projet.',
  },
  {
    id: 'activity',
    label: 'Activités',
    description: 'Activité qui vous est affectée, activité terminée dans vos projets.',
  },
  {
    id: 'deadline',
    label: "Rappels d'échéance",
    description: 'Chaque matin : échéances dans les 2 jours, et rappel hebdomadaire des activités en retard.',
  },
];

export function NotificationsSection() {
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);

  useEffect(() => {
    let annule = false;
    userService
      .notificationPreferences()
      .then((p) => {
        if (!annule) setPreferences(p);
      })
      .catch((err) => {
        if (!annule) setError(messageErreur(err, 'Chargement impossible.'));
      });
    return () => {
      annule = true;
    };
  }, []);

  const changer = async (id: keyof NotificationPreferences, actif: boolean) => {
    setError(null);
    setEnCours(true);
    try {
      setPreferences(await userService.updateNotificationPreferences({ [id]: actif }));
    } catch (err) {
      setError(messageErreur(err, 'Enregistrement impossible.'));
    } finally {
      setEnCours(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Notifications</h2>
        <p className="text-sm text-muted-foreground">
          Choisissez les notifications à recevoir dans votre centre de notifications.
        </p>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>Notifications reçues</CardTitle>
          <CardDescription>Le choix est enregistré immédiatement.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {!preferences && !error && <Spinner />}
          {preferences &&
            PREFERENCES.map((p) => (
              <div key={p.id} className="flex items-start justify-between gap-4 rounded-lg border border-border p-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{p.label}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{p.description}</p>
                </div>
                <Switch
                  aria-label={p.label}
                  checked={preferences[p.id]}
                  disabled={enCours}
                  onChange={(e) => void changer(p.id, e.target.checked)}
                />
              </div>
            ))}
        </CardContent>
      </Card>
    </div>
  );
}
