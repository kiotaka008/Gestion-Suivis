package com.gestionsuivis.backend.service.compte;

import com.gestionsuivis.backend.config.ExecuteurOrganisation;
import com.gestionsuivis.backend.entity.JetonReinitialisation;
import com.gestionsuivis.backend.entity.Organisation;
import com.gestionsuivis.backend.entity.StatutOrganisation;
import com.gestionsuivis.backend.entity.Utilisateur;
import com.gestionsuivis.backend.exception.RequeteInvalideException;
import com.gestionsuivis.backend.repository.JetonReinitialisationRepository;
import com.gestionsuivis.backend.repository.OrganisationRepository;
import com.gestionsuivis.backend.repository.UtilisateurRepository;
import com.gestionsuivis.backend.service.AuditService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.env.Environment;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;

/**
 * Mot de passe oublié et invitations : lien personnel à usage unique envoyé par email.
 * <ul>
 *   <li>jeton aléatoire de 256 bits, dont seul le hachage est stocké ;</li>
 *   <li>valable 30 minutes (72 heures pour une invitation), une nouvelle demande annule la précédente ;</li>
 *   <li>transmis dans le fragment de l'URL ({@code #token=}), jamais envoyé à un serveur web ;</li>
 *   <li>changer le mot de passe ferme toutes les sessions ouvertes.</li>
 * </ul>
 */
@Slf4j
@Service
public class ReinitialisationService {

    public static final Duration DUREE_REINITIALISATION = Duration.ofMinutes(30);
    public static final Duration DUREE_INVITATION = Duration.ofHours(72);
    static final String LIEN_INVALIDE = "Ce lien est invalide ou a expiré. Faites une nouvelle demande.";

    private final JetonReinitialisationRepository jetons;
    private final UtilisateurRepository utilisateurs;
    private final OrganisationRepository organisations;
    private final ExecuteurOrganisation executeur;
    private final PasswordEncoder encodeur;
    private final ServiceEmail emails;
    private final AuditService audit;
    private final Clock horloge;
    private final String urlFrontend;
    private final SecureRandom aleatoire = new SecureRandom();

    public ReinitialisationService(JetonReinitialisationRepository jetons, UtilisateurRepository utilisateurs,
                                   OrganisationRepository organisations, ExecuteurOrganisation executeur,
                                   PasswordEncoder encodeur, ServiceEmail emails, AuditService audit, Clock horloge,
                                   Environment environnement) {
        this.jetons = jetons;
        this.utilisateurs = utilisateurs;
        this.organisations = organisations;
        this.executeur = executeur;
        this.encodeur = encodeur;
        this.emails = emails;
        this.audit = audit;
        this.horloge = horloge;
        this.urlFrontend = environnement.getProperty("FRONTEND_URL", "http://localhost:5173")
                .trim().replaceAll("/+$", "");
    }

    /** Rend la main immédiatement, que l'email corresponde ou non à un compte. */
    public void demander(String email) {
        emails.enArrierePlan(() -> traiterDemande(email));
    }

    void traiterDemande(String saisie) {
        String email = saisie.trim().toLowerCase(Locale.ROOT);
        int comptesTrouves = 0;
        for (Organisation organisation : organisations.findAll()) {
            if (organisation.getStatut() == StatutOrganisation.SUSPENDUE) {
                continue;
            }
            try {
                var trouve = executeur.lire(organisation.getId(), () -> utilisateurs.findByEmailIgnoreCase(email))
                        .filter(Utilisateur::isActif);
                if (trouve.isPresent()) {
                    comptesTrouves++;
                    Utilisateur compte = trouve.get();
                    String lien = creerLien(compte, DUREE_REINITIALISATION);
                    emails.envoyerMaintenant(compte.getEmail(), "Réinitialisation de votre mot de passe", """
                            Bonjour %s,

                            Une réinitialisation du mot de passe de votre compte « %s » a été demandée.
                            Choisissez un nouveau mot de passe avec ce lien, valable 30 minutes :

                            %s

                            Si vous n'êtes pas à l'origine de cette demande, ignorez cet email :
                            votre mot de passe reste inchangé.
                            """.formatted(compte.getNom(), organisation.getNom(), lien));
                }
            } catch (RuntimeException e) {
                log.error("Erreur lors du traitement de la demande de réinitialisation pour l'organisation {} ({})",
                        organisation.getId(), ServiceEmail.masquerEmail(email), e);
            }
        }
        if (comptesTrouves == 0) {
            log.info("Demande de réinitialisation ignorée : aucun compte actif trouvé pour {}",
                    ServiceEmail.masquerEmail(email));
        }
    }

    /** Invite un compte déjà créé à choisir son mot de passe. */
    public void inviter(Utilisateur compte, String nomOrganisation) {
        String lien = creerLien(compte, DUREE_INVITATION);
        emails.envoyer(compte.getEmail(), "Votre accès à " + nomOrganisation, """
                Bonjour %s,

                Un compte a été créé pour vous dans l'espace « %s ».
                Choisissez votre mot de passe avec ce lien, valable 72 heures :

                %s
                """.formatted(compte.getNom(), nomOrganisation, lien));
    }

    private String creerLien(Utilisateur compte, Duration duree) {
        byte[] octets = new byte[32];
        aleatoire.nextBytes(octets);
        String jeton = Base64.getUrlEncoder().withoutPadding().encodeToString(octets);
        Instant maintenant = horloge.instant();
        executeur.ecrire(compte.getOrganisationId(), () -> {
            jetons.invalider(compte.getId(), maintenant);
            JetonReinitialisation entite = new JetonReinitialisation();
            entite.setOrganisationId(compte.getOrganisationId());
            entite.setUtilisateurId(compte.getId());
            entite.setHache(hacher(jeton));
            entite.setExpiration(maintenant.plus(duree));
            entite.setDateCreation(maintenant);
            jetons.save(entite);
        });
        return urlFrontend + "/reset-password#token=" + jeton;
    }

    /** Remplace le mot de passe ; le jeton est consommé et les sessions ouvertes sont fermées. */
    public void reinitialiser(String jeton, String nouveauMotDePasse) {
        JetonReinitialisation entite = jetons.findByHache(hacher(jeton))
                .orElseThrow(() -> new RequeteInvalideException("token", LIEN_INVALIDE));
        Utilisateur compte = executeur.ecrire(entite.getOrganisationId(), () -> {
            Instant maintenant = horloge.instant();
            if (jetons.consommer(entite.getId(), maintenant) == 0) {
                throw new RequeteInvalideException("token", LIEN_INVALIDE);
            }
            Utilisateur utilisateur = utilisateurs.findById(entite.getUtilisateurId())
                    .filter(Utilisateur::isActif)
                    .orElseThrow(() -> new RequeteInvalideException("token", LIEN_INVALIDE));
            utilisateur.setMotDePasseHash(encodeur.encode(nouveauMotDePasse));
            utilisateur.setVersionJeton(utilisateur.getVersionJeton() + 1);
            jetons.invalider(utilisateur.getId(), maintenant);
            audit.journaliser(utilisateur.getId(), "password_changed", AuditService.UTILISATEUR, utilisateur.getId());
            return utilisateur;
        });
        log.info("Mot de passe réinitialisé pour l'utilisateur {}", compte.getId());
        emails.envoyer(compte.getEmail(), "Votre mot de passe a été modifié", """
                Bonjour %s,

                Le mot de passe de votre compte vient d'être modifié et vos sessions ouvertes ont été fermées.
                Si vous n'êtes pas à l'origine de ce changement, prévenez immédiatement votre administrateur.
                """.formatted(compte.getNom()));
    }

    @Transactional
    @Scheduled(cron = "0 30 3 * * *")
    public void purger() {
        jetons.purger(horloge.instant().minus(Duration.ofDays(7)));
    }

    static String hacher(String jeton) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(jeton.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
