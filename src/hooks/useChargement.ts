import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { ApiError } from '../services/ApiError';

export function messageErreur(err: unknown, defaut = 'Une erreur est survenue.'): string {
  return err instanceof ApiError ? err.message : defaut;
}

/** Charge une donnée à l'ouverture de la page. `charger` doit être une fonction stable (hors composant). */
export function useChargement<T>(charger: () => Promise<T>): {
  data: T | null;
  setData: Dispatch<SetStateAction<T | null>>;
  error: string | null;
  setError: Dispatch<SetStateAction<string | null>>;
  isLoading: boolean;
} {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let annule = false;
    charger()
      .then((resultat) => {
        if (!annule) setData(resultat);
      })
      .catch((err) => {
        if (!annule) setError(messageErreur(err, 'Chargement impossible.'));
      })
      .finally(() => {
        if (!annule) setIsLoading(false);
      });
    return () => {
      annule = true;
    };
  }, [charger]);

  return { data, setData, error, setError, isLoading };
}
