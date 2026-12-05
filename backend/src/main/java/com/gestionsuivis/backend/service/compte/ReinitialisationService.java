package com.gestionsuivis.backend.service.compte;

import com.gestionsuivis.backend.config.ExecuteurOrganisation;
import com.gestionsuivis.backend.entity.CodeReinitialisation;
import com.gestionsuivis.backend.entity.JetonReinitialisation;
import com.gestionsuivis.backend.entity.Organisation;
import com.gestionsuivis.backend.entity.StatutOrganisation;
import com.gestionsuivis.backend.entity.Utilisateur;
import com.gestionsuivis.backend.exception.RequeteInvalideException;
import com.gestionsuivis.backend.exception.ServiceIndisponibleException;
import com.gestionsuivis.backend.repository.CodeReinitialisationRepository;
import com.gestionsuivis.backend.repository.JetonReinitialisationRepository;
import com.gestionsuivis.backend.repository.OrganisationRepository;
import com.gestionsuivis.backend.repository.UtilisateurRepository;
import com.gestionsuivis.backend.security.LimiteurConnexion;
import com.gestionsuivis.backend.security.SecuriteProperties;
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
import java.util.HexFormat;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Locale;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.util.List;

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
    public static final Duration DUREE_CODE = Duration.ofMinutes(15);
    public static final int MAX_TENTATIVES_CODE = 5;
    static final String LIEN_INVALIDE = "Ce lien est invalide ou a expiré. Faites une nouvelle demande.";
    static final String CODE_INVALIDE = "Le code est invalide ou a expiré. Demandez un nouveau code.";

    private final JetonReinitialisationRepository jetons;
    private final CodeReinitialisationRepository codes;
    private final UtilisateurRepository utilisateurs;
    private final OrganisationRepository organisations;
    private final ExecuteurOrganisation executeur;
    private final PasswordEncoder encodeur;
    private final ServiceEmail emails;
    private final AuditService audit;
    private final Clock horloge;
    private final SecuriteProperties securite;
    private final String urlFrontend;
    private final SecureRandom aleatoire = new SecureRandom();

    public ReinitialisationService(JetonReinitialisationRepository jetons, CodeReinitialisationRepository codes,
                                   UtilisateurRepository utilisateurs,
                                   OrganisationRepository organisations, ExecuteurOrganisation executeur,
                                   PasswordEncoder encodeur, ServiceEmail emails, AuditService audit, Clock horloge,
                                   Environment environnement, SecuriteProperties securite) {
        this.jetons = jetons;
        this.codes = codes;
        this.utilisateurs = utilisateurs;
        this.organisations = organisations;
        this.executeur = executeur;
        this.encodeur = encodeur;
        this.emails = emails;
        this.audit = audit;
        this.horloge = horloge;
        this.securite = securite;
        this.urlFrontend = environnement.getProperty("FRONTEND_URL", "http://localhost:5173")
                .trim().replaceAll("/+$", "");
    }

    /** Met la demande en file sans révéler si l'adresse correspond à un compte. */
    public void demanderCode(String email) {
        if (!emails.enArrierePlanConfidentiel(() -> traiterDemandeCode(email))) {
            throw new ServiceIndisponibleException("La récupération est momentanément indisponible. Réessayez plus tard.");
        }
    }

    void traiterDemandeCode(String saisie) {
        String email = LimiteurConnexion.normaliserEmail(saisie);
        if (email == null) {
            return;
        }
        String emailHache = hacher(email);
        for (Organisation organisation : organisations.findAll()) {
            if (organisation.getStatut() == StatutOrganisation.SUSPENDUE) {
                continue;
            }
            executeur.lire(organisation.getId(), () -> utilisateurs.findByEmailIgnoreCase(email))
                    .filter(Utilisateur::isActif)
                    .ifPresent(compte -> creerEtEnvoyerCode(compte, organisation, emailHache));
        }
    }

    private void creerEtEnvoyerCode(Utilisateur compte, Organisation organisation, String emailHache) {
        Instant maintenant = horloge.instant();
        String code = nouveauCode(emailHache, maintenant);
        CodeReinitialisation defi = executeur.ecrire(compte.getOrganisationId(), () -> {
            codes.invaliderUtilisateur(compte.getId(), maintenant);
            CodeReinitialisation nouveau = new CodeReinitialisation();
            nouveau.setOrganisationId(compte.getOrganisationId());
            nouveau.setUtilisateurId(compte.getId());
            nouveau.setEmailHache(emailHache);
            nouveau.setCodeHache(hacherCode(emailHache, code));
            nouveau.setExpiration(maintenant.plus(DUREE_CODE));
            nouveau.setDateCreation(maintenant);
            return codes.saveAndFlush(nouveau);
        });
        String texte = """
                Bonjour %s,

                Voici votre code de vérification pour récupérer l'accès à votre compte %s sur ALTIORA-PREST :

                %s

                Ce code expire dans 15 minutes et ne peut être utilisé qu'une seule fois.
                Si vous n'avez pas demandé ce code, ignorez cet email. Votre mot de passe reste inchangé.
                """.formatted(compte.getNom(), organisation.getNom(), code);
        emails.envoyerCodeRecuperation(compte.getEmail(), "Votre code de récupération ALTIORA-PREST",
                texte, () -> executeur.ecrire(compte.getOrganisationId(),
                        () -> codes.invalider(defi.getId(), horloge.instant())));
    }

    private String nouveauCode(String emailHache, Instant maintenant) {
        List<CodeReinitialisation> actifs = codes
                .findByEmailHacheAndCodeHacheIsNotNullAndUtiliseLeIsNullAndInvalideLeIsNullAndExpirationAfterAndTentativesLessThanOrderByDateCreationDesc(
                        emailHache, maintenant, MAX_TENTATIVES_CODE);
        for (;;) {
            String code = "%06d".formatted(aleatoire.nextInt(1_000_000));
            String hache = hacherCode(emailHache, code);
            boolean dejaUtilise = actifs.stream().anyMatch(defi -> MessageDigest.isEqual(
                    defi.getCodeHache().getBytes(StandardCharsets.US_ASCII),
                    hache.getBytes(StandardCharsets.US_ASCII)));
            if (!dejaUtilise) {
                return code;
            }
        }
    }

    /** Vérifie le code et renvoie une preuve aléatoire distincte, jamais le code lui-même. */
    @Transactional
    public String verifierCode(String emailSaisi, String code) {
        String emailHache = hacher(LimiteurConnexion.normaliserEmail(emailSaisi));
        Instant maintenant = horloge.instant();
        List<CodeReinitialisation> actifs = codes
                .findByEmailHacheAndCodeHacheIsNotNullAndUtiliseLeIsNullAndInvalideLeIsNullAndExpirationAfterAndTentativesLessThanOrderByDateCreationDesc(
                        emailHache, maintenant, MAX_TENTATIVES_CODE);
        String codeHache = hacherCode(emailHache, code);
        CodeReinitialisation correspondant = actifs.stream()
                .filter(defi -> MessageDigest.isEqual(
                        defi.getCodeHache().getBytes(StandardCharsets.US_ASCII),
                        codeHache.getBytes(StandardCharsets.US_ASCII)))
                .findFirst().orElse(null);
        if (correspondant == null) {
            actifs.forEach(defi -> codes.incrementerTentatives(defi.getId(), maintenant));
            log.warn("Échec de vérification d'un code de récupération");
            throw new RequeteInvalideException("code", CODE_INVALIDE);
        }

        boolean compteValide = organisations.findById(correspondant.getOrganisationId())
                .filter(organisation -> organisation.getStatut() != StatutOrganisation.SUSPENDUE)
                .flatMap(organisation -> executeur.lire(organisation.getId(),
                        () -> utilisateurs.findById(correspondant.getUtilisateurId())
                                .filter(Utilisateur::isActif)))
                .isPresent();
        if (!compteValide) {
            throw new RequeteInvalideException("code", CODE_INVALIDE);
        }

        String preuve = jetonAleatoire();
        if (codes.verifierCode(correspondant.getId(), maintenant, hacher(preuve)) != 1) {
            throw new RequeteInvalideException("code", CODE_INVALIDE);
        }
        log.info("Code de récupération vérifié");
        return preuve;
    }

    /** Modifie le seul mot de passe du compte visé et consomme la preuve de vérification. */
    public void completerReinitialisation(String preuve, String nouveauMotDePasse) {
        String preuveHachee = hacher(preuve);
        CodeReinitialisation defi = codes.findByJetonReinitialisationHacheAndTermineLeIsNullAndExpirationAfter(
                        preuveHachee, horloge.instant())
                .orElseThrow(() -> new RequeteInvalideException("resetToken", CODE_INVALIDE));
        if (organisations.existsByIdAndStatut(defi.getOrganisationId(), StatutOrganisation.SUSPENDUE)) {
            throw new RequeteInvalideException("resetToken", CODE_INVALIDE);
        }
        executeur.ecrire(defi.getOrganisationId(), () -> {
            Instant maintenant = horloge.instant();
            if (codes.consommerJeton(defi.getId(), preuveHachee, maintenant) != 1) {
                throw new RequeteInvalideException("resetToken", CODE_INVALIDE);
            }
            Utilisateur utilisateur = utilisateurs.findById(defi.getUtilisateurId())
                    .filter(Utilisateur::isActif)
                    .orElseThrow(() -> new RequeteInvalideException("resetToken", CODE_INVALIDE));
            utilisateur.setMotDePasseHash(encodeur.encode(nouveauMotDePasse));
            utilisateur.setVersionJeton(utilisateur.getVersionJeton() + 1);
            codes.invaliderUtilisateur(utilisateur.getId(), maintenant);
            audit.journaliser(utilisateur.getId(), "password_changed", AuditService.UTILISATEUR, utilisateur.getId());
            return utilisateur;
        });
        log.info("Mot de passe réinitialisé après vérification par code");
    }

    private String jetonAleatoire() {
        byte[] octets = new byte[32];
        aleatoire.nextBytes(octets);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(octets);
    }

    private String hacherCode(String emailHache, String code) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(securite.secretJwt(), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal((emailHache + ":" + code).getBytes(StandardCharsets.UTF_8)));
        } catch (java.security.GeneralSecurityException e) {
            throw new IllegalStateException("Impossible de protéger le code de récupération.", e);
        }
    }

    /** Rend la main immédiatement, que l'email corresponde ou non à un compte. */
    public void demander(String email) {
        emails.enArrierePlan(() -> traiterDemande(email));
    }

    void traiterDemande(String saisie) {
        String email = saisie.trim().toLowerCase(Locale.ROOT);
        for (Organisation organisation : organisations.findAll()) {
            if (organisation.getStatut() == StatutOrganisation.SUSPENDUE) {
                continue;
            }
            executeur.lire(organisation.getId(), () -> utilisateurs.findByEmailIgnoreCase(email))
                    .filter(Utilisateur::isActif)
                    .ifPresent(compte -> {
                        String lien = creerLien(compte, DUREE_REINITIALISATION);
                        emails.envoyerMaintenant(compte.getEmail(), "Réinitialisation de votre mot de passe", """
                                Bonjour %s,

                                Une réinitialisation du mot de passe de votre compte « %s » a été demandée.
                                Choisissez un nouveau mot de passe avec ce lien, valable 30 minutes :

                                %s

                                Si vous n'êtes pas à l'origine de cette demande, ignorez cet email :
                                votre mot de passe reste inchangé.
                                """.formatted(compte.getNom(), organisation.getNom(), lien));
                    });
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
        codes.purger(horloge.instant().minus(Duration.ofDays(7)));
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
