import type { Invoice } from '../types/models';

/** Une cellule qui commence par = + - @ serait exécutée comme une formule par un tableur. */
function cellule(valeur: string | number): string {
  const texte = String(valeur);
  const sure = /^[=+\-@\t\r]/.test(texte) ? `'${texte}` : texte;
  return `"${sure.replace(/"/g, '""')}"`;
}

/** Télécharge les factures au format CSV (séparateur « ; », lisible par Excel en français). */
export function telechargerFactures(factures: Invoice[], nom: string): void {
  const lignes = [
    ['Facture', 'Organisation', 'Plan', 'Montant (EUR)', 'Statut', 'Émise le', 'Échéance'],
    ...factures.map((f) => [
      f.number, f.organizationName, f.plan, f.amount, f.status, f.issuedAt.slice(0, 10), f.dueAt.slice(0, 10),
    ]),
  ];
  const contenu = '\ufeff' + lignes.map((l) => l.map(cellule).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob([contenu], { type: 'text/csv;charset=utf-8' }));
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = nom;
  lien.click();
  URL.revokeObjectURL(url);
}
