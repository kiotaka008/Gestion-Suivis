package com.gestionsuivis.backend.service;

import com.gestionsuivis.backend.entity.Projet;
import com.gestionsuivis.backend.entity.Utilisateur;
import com.gestionsuivis.backend.repository.OrganisationRepository;
import com.gestionsuivis.backend.service.compte.ReinitialisationService;
import com.gestionsuivis.backend.service.compte.ServiceEmail;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/** Invitations et affectations : aucun email avant la validation de la transaction. */
@Slf4j
@Service
public class ServiceEmailsEquipe {
    private final ServiceEmail emails;
    private final ReinitialisationService invitations;
    private final OrganisationRepository organisations;
    private final String urlFrontend;

    public ServiceEmailsEquipe(ServiceEmail emails, ReinitialisationService invitations,
                               OrganisationRepository organisations, Environment environnement) {
        this.emails = emails;
        this.invitations = invitations;
        this.organisations = organisations;
        this.urlFrontend = environnement.getProperty("FRONTEND_URL", "http://localhost:5173")
                .trim().replaceAll("/+$", "");
    }

    public void inviter(Utilisateur compte) {
        if (!compte.isActif()) {
            return;
        }
        String organisation = organisations.findById(compte.getOrganisationId())
                .map(o -> o.getNom()).orElse("Gestion-Suivis");
        // Copie des seuls champs requis, sans conserver une entité Hibernate dans la file.
        Utilisateur destinataire = new Utilisateur();
        destinataire.setId(compte.getId());
        destinataire.setOrganisationId(compte.getOrganisationId());
        destinataire.setNom(compte.getNom());
        destinataire.setEmail(compte.getEmail());
        apresValidation(() -> emails.enArrierePlan(() -> invitations.inviter(destinataire, organisation)));
    }

    public void affecter(Projet projet, Utilisateur compte, boolean responsable) {
        if (!compte.isActif()) {
            return;
        }
        String destinataire = compte.getEmail();
        String role = responsable ? "responsable" : "membre";
        String sujet = "Vous êtes " + role + " du projet « " + projet.getNom() + " »";
        String texte = """
                Bonjour %s,

                Vous avez été désigné comme %s du projet « %s » dans Gestion-Suivis.
                Connectez-vous avec votre compte pour consulter le projet :

                %s/projects/%s

                Si vous venez de recevoir une invitation à votre compte, choisissez d'abord
                votre mot de passe à l'aide de cette invitation.
                """.formatted(compte.getNom(), role, projet.getNom(), urlFrontend, projet.getId());
        apresValidation(() -> emails.envoyer(destinataire, sujet, texte));
    }

    private static void apresValidation(Runnable envoi) {
        Runnable sansBlocage = () -> {
            try {
                envoi.run();
            } catch (RuntimeException e) {
                log.error("Impossible de préparer l'email de l'équipe", e);
            }
        };
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    sansBlocage.run();
                }
            });
        } else {
            sansBlocage.run();
        }
    }
}
