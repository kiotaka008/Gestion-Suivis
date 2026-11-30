import type { PlanId } from '../types/models';

/**
 * Taux indicatif utilisé pour l'affichage de la démonstration.
 * Les montants de référence restent exprimés en euros dans les données mock.
 */
export const EUR_TO_MGA = 5000;

export function toMGA(amountEur: number): number {
  return Math.round(amountEur * EUR_TO_MGA);
}

/** Formate un montant (base EUR) en ariary malgache : « 1 245 000 Ar ». */
export function formatMGA(amountEur: number): string {
  return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(toMGA(amountEur))} Ar`;
}

/** Version compacte pour les axes de graphiques : « 62,4 M Ar ». */
export function formatMGAShort(amountEur: number): string {
  const amount = toMGA(amountEur);
  if (amount >= 1_000_000) {
    return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(
      amount / 1_000_000
    )} M Ar`;
  }
  if (amount >= 1_000) {
    return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(
      amount / 1_000
    )} k Ar`;
  }
  return `${amount} Ar`;
}

/** Tarifs mensuels de référence, en euros. */
export const PLAN_PRICES_EUR: Record<PlanId, number> = {
  starter: 49,
  pro: 249,
  enterprise: 990,
};

export const PLAN_LABELS: Record<PlanId, string> = {
  starter: 'Starter',
  pro: 'Pro',
  enterprise: 'Enterprise',
};
