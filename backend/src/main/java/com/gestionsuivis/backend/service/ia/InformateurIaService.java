package com.gestionsuivis.backend.service.ia;

import com.gestionsuivis.backend.config.ExecuteurOrganisation;
import com.gestionsuivis.backend.dto.ia.AnalyseRisquesIaReponse;
import com.gestionsuivis.backend.dto.ia.AnalyseRisquesIaRequete;
import com.gestionsuivis.backend.entity.Activite;
import com.gestionsuivis.backend.entity.Organisation;
import com.gestionsuivis.backend.entity.Projet;
import com.gestionsuivis.backend.entity.StatutOrganisation;
import com.gestionsuivis.backend.entity.TypeNotification;
import com.gestionsuivis.backend.entity.Utilisateur;
import com.gestionsuivis.backend.repository.ActiviteRepository;
import com.gestionsuivis.backend.repository.NotificationRepository;
import com.gestionsuivis.backend.repository.OrganisationRepository;
import com.gestionsuivis.backend.repository.ProjetRepository;
import com.gestionsuivis.backend.security.ControleAcces;
import com.gestionsuivis.backend.security.UtilisateurCourant;
import com.gestionsuivis.backend.service.NotificationService;
import com.gestionsuivis.backend.service.compte.ServiceEmail;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.env.Environment;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Informateur IA proactif : détecte les projets en retard ou à risque, demande
 * une recommandation au service IA (avec repli déterministe si indisponible),
 * envoie une notification {@link TypeNotification#IA} et un email au chef de projet.
 */
@Slf4j
@Service
public class InformateurIaService {

    static final int JOURS_ALERTE_PROJET = 3;
    static final int JOURS_RELANCE_RETARD = 7;

    public record BilanInformateur(int projetsAnalyses, int alertesEnvoyees) {
    }

    private record ProjetAlerte(UUID id, String nom, String description, LocalDate echeance,
                                int avancement, boolean enRetard, long joursEcart,
                                int nbActivitesRetard, int nbActivitesTotal,
                                List<Map<String, Object>> lignesIa,
                                UUID chefId, String chefNom, String chefEmail, boolean chefActif) {
    }

    private final OrganisationRepository organisations;
    private final ProjetRepository projets;
    private final ActiviteRepository activites;
    private final NotificationRepository notificationsRepository;
    private final NotificationService notifications;
    private final ServiceEmail emails;
    private final ServiceIaClient clientIa;
    private final ExecuteurOrganisation executeur;
    private final ControleAcces controle;
    private final UtilisateurCourant utilisateurCourant;
    private final Clock horloge;
    private final String urlFrontend;

    public InformateurIaService(OrganisationRepository organisations, ProjetRepository projets,
                                ActiviteRepository activites, NotificationRepository notificationsRepository,
                                NotificationService notifications, ServiceEmail emails, ServiceIaClient clientIa,
                                ExecuteurOrganisation executeur, ControleAcces controle,
                                UtilisateurCourant utilisateurCourant, Clock horloge, Environment environnement) {
        this.organisations = organisations;
        this.projets = projets;
        this.activites = activites;
        this.notificationsRepository = notificationsRepository;
        this.notifications = notifications;
        this.emails = emails;
        this.clientIa = clientIa;
        this.executeur = executeur;
        this.controle = controle;
        this.utilisateurCourant = utilisateurCourant;
        this.horloge = horloge;
        this.urlFrontend = environnement.getProperty("FRONTEND_URL", "http://localhost:5173")
                .trim().replaceAll("/+$", "");
    }

    @Scheduled(cron = "${IA_INFORMATEUR_CRON:0 30 7 * * *}")
    public void analyserToutesOrganisations() {
        for (Organisation organisation : organisations.findAll()) {
            if (organisation.getStatut() == StatutOrganisation.SUSPENDUE) {
                continue;
            }
            try {
                BilanInformateur bilan = analyserOrganisation(organisation.getId());
                log.info("Informateur IA [{}] : {} projet(s) à risque, {} alerte(s) envoyée(s)",
                        organisation.getId(), bilan.projetsAnalyses(), bilan.alertesEnvoyees());
            } catch (RuntimeException e) {
                log.error("Échec de l'informateur IA pour l'organisation {}", organisation.getId(), e);
            }
        }
    }

    /** Déclenchement manuel par un administrateur pour l'organisation courante. */
    public BilanInformateur verifierOrganisationCourante() {
        var u = utilisateurCourant.obtenir();
        controle.verifierAdmin(u);
        return analyserOrganisation(u.organisationId());
    }

    BilanInformateur analyserOrganisation(UUID organisationId) {
        LocalDate aujourdHui = LocalDate.now(horloge);
        // 1. Lecture hors transaction longue : repère les projets en retard ou à risque.
        List<ProjetAlerte> alertes = executeur.lire(organisationId, () -> collecterProjetsARisque(aujourdHui));
        int envoyees = 0;

        for (ProjetAlerte alerte : alertes) {
            if (!alerte.chefActif() || alerte.chefEmail() == null) {
                continue;
            }
            String titre = alerte.enRetard()
                    ? "Alerte IA : projet « " + alerte.nom() + " » en retard"
                    : "Alerte IA : risque détecté sur « " + alerte.nom() + " »";
            Instant seuil = (alerte.enRetard()
                    ? aujourdHui.minusDays(JOURS_RELANCE_RETARD - 1)
                    : aujourdHui)
                    .atStartOfDay(horloge.getZone()).toInstant();

            boolean dejaNotifie = executeur.lire(organisationId, () ->
                    notificationsRepository.existsByDestinataireIdAndTypeAndMessageAndDateCreationAfter(
                            alerte.chefId(), TypeNotification.IA, resumeCourt(alerte), seuil));
            if (dejaNotifie) {
                continue;
            }

            // 2. Appel IA hors transaction (avec repli déterministe si le service IA est indisponible).
            String recommandation = recommanderAvecIa(alerte);
            String messageNotification = resumeCourt(alerte);

            executeur.ecrire(organisationId, () -> {
                Utilisateur destinataire = new Utilisateur();
                destinataire.setId(alerte.chefId());
                destinataire.setActif(true);
                notifications.notifier(destinataire, null, TypeNotification.IA, titre, messageNotification);
            });

            String corpsEmail = """
                    Bonjour %s,

                    L'assistant IA de Gestion-Suivis a analysé le projet « %s » :

                    %s

                    Recommandation de l'IA :
                    %s

                    Consulter le projet : %s/projects/%s
                    """.formatted(alerte.chefNom(), alerte.nom(), messageNotification,
                    recommandation, urlFrontend, alerte.id());
            emails.envoyer(alerte.chefEmail(), titre, corpsEmail);
            envoyees++;
        }
        return new BilanInformateur(alertes.size(), envoyees);
    }

    private List<ProjetAlerte> collecterProjetsARisque(LocalDate aujourdHui) {
        List<ProjetAlerte> resultat = new ArrayList<>();
        for (Projet projet : projets.findAll()) {
            if (projet.getStatut().estClos() || projet.getChefDeProjet() == null) {
                continue;
            }
            List<Activite> listeActivites = activites.findByProjetId(projet.getId());
            int nbRetard = (int) listeActivites.stream()
                    .filter(a -> !a.estTerminee() && a.getDateEcheance() != null && a.getDateEcheance().isBefore(aujourdHui))
                    .count();
            boolean projetEnRetard = projet.getDateEcheance() != null && projet.getDateEcheance().isBefore(aujourdHui);
            boolean echeanceProche = projet.getDateEcheance() != null
                    && !projetEnRetard
                    && !projet.getDateEcheance().isAfter(aujourdHui.plusDays(JOURS_ALERTE_PROJET));
            if (!projetEnRetard && !echeanceProche && nbRetard == 0) {
                continue;
            }
            long joursEcart = projet.getDateEcheance() == null ? 0
                    : ChronoUnit.DAYS.between(aujourdHui, projet.getDateEcheance());
            List<Map<String, Object>> lignes = listeActivites.stream().limit(50).map(a -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("title", a.getTitre());
                m.put("status", a.getStatut().json());
                m.put("due_date", a.getDateEcheance() == null ? "non définie" : a.getDateEcheance().toString());
                m.put("priority", a.getPriorite().json());
                m.put("progress", a.getAvancement());
                return m;
            }).toList();
            Utilisateur chef = projet.getChefDeProjet();
            resultat.add(new ProjetAlerte(projet.getId(), projet.getNom(), projet.getDescription(),
                    projet.getDateEcheance(), projet.getAvancement(), projetEnRetard, joursEcart,
                    nbRetard, listeActivites.size(), lignes,
                    chef.getId(), chef.getNom(), chef.getEmail(), chef.isActif()));
        }
        return resultat;
    }

    private String recommanderAvecIa(ProjetAlerte alerte) {
        try {
            AnalyseRisquesIaReponse reponse = clientIa.analyserRisques(
                    new AnalyseRisquesIaRequete(alerte.nom(), alerte.description(), alerte.lignesIa(), "fr"),
                    alerte.chefId().toString());
            if (reponse != null && reponse.summary() != null && !reponse.summary().isBlank()) {
                return reponse.summary().trim();
            }
        } catch (RuntimeException e) {
            log.warn("Service IA indisponible pour l'informateur (projet {}), utilisation de la recommandation locale : {}",
                    alerte.id(), e.getMessage());
        }
        return recommandationLocale(alerte);
    }

    static String resumeCourt(ProjetAlerte alerte) {
        if (alerte.enRetard()) {
            return "Projet en retard de " + Math.abs(alerte.joursEcart()) + " jour(s) (échéance : "
                    + alerte.echeance() + ", avancement : " + alerte.avancement() + "%, "
                    + alerte.nbActivitesRetard() + " activité(s) en retard).";
        }
        if (alerte.nbActivitesRetard() > 0) {
            return alerte.nbActivitesRetard() + " activité(s) en retard détectée(s) sur "
                    + alerte.nbActivitesTotal() + " (avancement global : " + alerte.avancement() + "%).";
        }
        return "Échéance du projet dans " + alerte.joursEcart() + " jour(s) ("
                + alerte.echeance() + ", avancement : " + alerte.avancement() + "%).";
    }

    static String recommandationLocale(ProjetAlerte alerte) {
        if (alerte.enRetard()) {
            return "Priorisez immédiatement les " + alerte.nbActivitesRetard()
                    + " activité(s) en retard, réaffectez les tâches bloquées si nécessaire et "
                    + "replanifiez l'échéance avec l'équipe.";
        }
        if (alerte.nbActivitesRetard() > 0) {
            return "Traitez en priorité les " + alerte.nbActivitesRetard()
                    + " activité(s) dépassées afin d'éviter un retard global sur le projet.";
        }
        return "Vérifiez l'avancement des dernières activités avant l'échéance du "
                + alerte.echeance() + " et confirmez les livrables avec les membres.";
    }
}
