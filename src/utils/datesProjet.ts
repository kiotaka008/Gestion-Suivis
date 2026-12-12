import type { Project } from '../types/models';

function formaterDate(iso: string): string {
  const [annee, mois, jour] = iso.slice(0, 10).split('-');
  return `${jour}/${mois}/${annee}`;
}

/** Message d'erreur si une date sort de l'intervalle du projet (dates vides ignorées). */
export function erreurDatesHorsProjet(
  projet: Pick<Project, 'startDate' | 'dueDate'> | undefined,
  debut: string,
  echeance: string
): string | null {
  const debutProjet = projet?.startDate?.slice(0, 10);
  const finProjet = projet?.dueDate?.slice(0, 10);
  const controles = [
    { date: debut, libelle: 'La date de début' },
    { date: echeance, libelle: "L'échéance" },
  ];
  for (const { date, libelle } of controles) {
    if (!date) continue;
    if (debutProjet && date < debutProjet) {
      return `${libelle} ne peut pas précéder le début du projet (${formaterDate(debutProjet)}).`;
    }
    if (finProjet && date > finProjet) {
      return `${libelle} ne peut pas dépasser l'échéance du projet (${formaterDate(finProjet)}).`;
    }
  }
  return null;
}
