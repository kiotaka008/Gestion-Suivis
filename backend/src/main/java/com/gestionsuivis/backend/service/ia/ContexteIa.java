package com.gestionsuivis.backend.service.ia;

import com.gestionsuivis.backend.entity.Activite;
import com.gestionsuivis.backend.entity.Projet;
import com.gestionsuivis.backend.service.rapport.Indicateurs;

import java.time.LocalDate;
import java.util.Collection;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.List;
import java.util.List;

/**
 * Résumé textuel des données de suivi visibles par l'utilisateur, ajouté à sa
 * question avant l'envoi au service IA (le service IA ignore les messages
 * {@code system}). Ne contient ni email ni nom de collaborateur ; longueur bornée.
 */
public final class ContexteIa {

    public static final int LONGUEUR_MAX = 6000;
    public static final int LONGUEUR_MAX_MESSAGE = 8000;
    private static final int NOMBRE_MAX_LIGNES = 10;
    private static final int NOMBRE_MAX_PROJETS = 20;
    private static final int NOMBRE_MAX_ACTIVITES = 20;

    private ContexteIa() {
    }

    public static String construire(String role, Collection<Projet> projets, Collection<Activite> activites,
                                    LocalDate aujourdHui) {
        Indicateurs indicateurs = Indicateurs.calculer(activites, aujourdHui);
        StringBuilder texte = new StringBuilder();
        texte.append("Contexte de suivi (données accessibles à l'utilisateur, rôle ").append(role)
                .append(", au ").append(aujourdHui).append(") :\n");
        texte.append("- Projets visibles : ").append(projets.size())
                .append(" (en retard : ").append(projets.stream().filter(p -> p.estEnRetard(aujourdHui)).count())
                .append(")\n");
        texte.append("- Activités visibles : ").append(indicateurs.total())
                .append(" (terminées ").append(indicateurs.terminees())
                .append(", en cours ").append(indicateurs.enCours())
                .append(", à faire ").append(indicateurs.aFaire())
                .append(", en retard ").append(indicateurs.enRetard())
                .append(" ; taux de réalisation ").append(indicateurs.tauxRealisation()).append(" %)\n");

        List<Projet> projetsEnRetard = projets.stream().filter(p -> p.estEnRetard(aujourdHui))
                .sorted(Comparator.comparing(Projet::getDateEcheance)).limit(NOMBRE_MAX_LIGNES).toList();
        if (!projetsEnRetard.isEmpty()) {
            texte.append("Projets en retard :\n");
            projetsEnRetard.forEach(p -> texte.append("  • ").append(p.getNom()).append(" — échéance ")
                    .append(p.getDateEcheance()).append(", avancement ")
                    .append(p.getAvancement()).append(" %\n"));
        }
        List<Activite> activitesEnRetard = activites.stream().filter(a -> a.estEnRetard(aujourdHui))
                .sorted(Comparator.comparing(Activite::getDateEcheance, Comparator.nullsLast(Comparator.naturalOrder())))
                .limit(NOMBRE_MAX_LIGNES).toList();
        if (!activitesEnRetard.isEmpty()) {
            texte.append("Activités en retard :\n");
            activitesEnRetard.forEach(a -> texte.append("  • ").append(a.getTitre()).append(" (projet ")
                    .append(a.getProjet().getNom()).append(") — échéance ").append(a.getDateEcheance())
                    .append(", priorité ").append(a.getPriorite().json()).append(", avancement ")
                    .append(a.getAvancement()).append(" %\n"));
        }
        ajouter(texte, "Projets :", projets.stream()
                .sorted(Comparator.comparing(Projet::getDateModification, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(NOMBRE_MAX_PROJETS)
                .map(p -> p.getNom() + " — statut " + p.getStatut().json() + ", priorité " + p.getPriorite().json()
                        + ", avancement " + p.getAvancement() + " %, échéance "
                        + (p.getDateEcheance() == null ? "non définie" : p.getDateEcheance()))
                .toList());
        ajouter(texte, "Activités récemment modifiées :", activites.stream()
                .filter(a -> a.getDateModification() != null)
                .sorted(Comparator.comparing(Activite::getDateModification).reversed())
                .limit(NOMBRE_MAX_ACTIVITES)
                .map(a -> a.getTitre() + " (projet " + a.getProjet().getNom() + ") — statut " + a.getStatut().json()
                        + ", avancement " + a.getAvancement() + " %, modifiée le "
                        + LocalDate.ofInstant(a.getDateModification(), ZoneId.systemDefault()))
                .toList());
        return texte.length() <= LONGUEUR_MAX ? texte.toString() : texte.substring(0, LONGUEUR_MAX) + "…\n";
    }

    private static void ajouter(StringBuilder texte, String titre, List<String> lignes) {
        if (!lignes.isEmpty()) {
            texte.append(titre).append('\n');
            lignes.forEach(l -> texte.append("  • ").append(l).append('\n'));
        }
    }

    /** Message envoyé au service IA : contexte puis question (seule la question est enregistrée). */
    public static String enrichir(String contexte, String question) {
        // Le service IA refuse un message de plus de 8000 caractères : la question est toujours
        // entière, c'est le contexte qui est raccourci.
        String liaison = "\nQuestion de l'utilisateur : ";
        int place = LONGUEUR_MAX_MESSAGE - liaison.length() - question.length();
        if (place <= 0) {
            return question;
        }
        return (contexte.length() <= place ? contexte : contexte.substring(0, place)) + liaison + question;
    }
}
