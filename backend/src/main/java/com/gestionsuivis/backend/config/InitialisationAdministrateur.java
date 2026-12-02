package com.gestionsuivis.backend.config;

import com.gestionsuivis.backend.entity.Organisation;
import com.gestionsuivis.backend.entity.Role;
import com.gestionsuivis.backend.entity.RolePlateforme;
import com.gestionsuivis.backend.entity.Utilisateur;
import com.gestionsuivis.backend.repository.OrganisationRepository;
import com.gestionsuivis.backend.repository.UtilisateurRepository;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.core.env.Environment;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Sur une base vide (aucune organisation), crée l'organisation initiale et son
 * compte administrateur, pour pouvoir se connecter. Si la base contient déjà des
 * organisations (par exemple le jeu de données de développement
 * {@code 20260930_002_projectmanager_dev_seed.sql}), rien n'est créé.
 * Le mot de passe vient de {@code INITIAL_ADMIN_PASSWORD} ; à défaut il est généré et affiché une
 * seule fois dans le journal. Il doit être
 * changé après la première connexion ({@code POST /api/auth/change-password}).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class InitialisationAdministrateur implements ApplicationRunner {

    static final String NOM_ORGANISATION = "Gestion-Suivis";
    static final String SLUG_ORGANISATION = "gestion-suivis";
    static final String EMAIL = "admin@gestion-suivis.com";
    static final String NOM = "Administrateur";

    private final OrganisationRepository organisations;
    private final UtilisateurRepository utilisateurs;
    private final ExecuteurOrganisation executeur;
    private final PasswordEncoder encodeur;
    private final Environment environnement;

    @Override
    public void run(ApplicationArguments arguments) {
        creerEditeur();
        if (organisations.findAll().stream().anyMatch(o -> !o.isPlateforme())) {
            log.info("Organisations déjà présentes : aucun compte initial créé.");
            return;
        }
        String fourni = environnement.getProperty("INITIAL_ADMIN_PASSWORD", "").trim();
        String motDePasse = fourni.isEmpty() ? motDePasseAleatoire() : fourni;
        Organisation organisation = new Organisation();
        organisation.setNom(NOM_ORGANISATION);
        organisation.setSlug(SLUG_ORGANISATION);
        Organisation creee = organisations.save(organisation);

        executeur.ecrire(creee.getId(), () -> {
            Utilisateur administrateur = new Utilisateur();
            administrateur.setEmail(EMAIL);
            administrateur.setNom(NOM);
            administrateur.setRole(Role.ADMIN);
            administrateur.setActif(true);
            administrateur.setMotDePasseHash(encodeur.encode(motDePasse));
            utilisateurs.save(administrateur);
        });
        log.warn("Organisation « {} » et compte administrateur initial créés ({}). "
                + "Changez son mot de passe dès la première connexion.", SLUG_ORGANISATION, EMAIL);
        if (fourni.isEmpty()) {
            log.warn("Mot de passe initial généré (affiché une seule fois) : {}", motDePasse);
        }
    }

    /** Premier compte de la console éditeur, si PLATFORM_ADMIN_EMAIL et PLATFORM_ADMIN_PASSWORD sont fournis. */
    private void creerEditeur() {
        String email = environnement.getProperty("PLATFORM_ADMIN_EMAIL", "").trim().toLowerCase(Locale.ROOT);
        String motDePasse = environnement.getProperty("PLATFORM_ADMIN_PASSWORD", "").trim();
        if (email.isEmpty() || organisations.findByPlateformeTrue().isPresent()) {
            return;
        }
        if (motDePasse.length() < 12) {
            log.error("PLATFORM_ADMIN_PASSWORD doit contenir au moins 12 caractères : console éditeur non créée.");
            return;
        }
        Organisation editeur = new Organisation();
        editeur.setNom("ALTIORA-PREST");
        editeur.setSlug("altiora-prest");
        editeur.setPlateforme(true);
        editeur.setSieges(1000);
        Organisation creee = organisations.save(editeur);
        executeur.ecrire(creee.getId(), () -> {
            Utilisateur compte = new Utilisateur();
            compte.setEmail(email);
            compte.setNom("Super administrateur");
            compte.setRole(Role.SUPER_ADMIN);
            compte.setRolePlateforme(RolePlateforme.SUPER_ADMIN);
            compte.setActif(true);
            compte.setMotDePasseHash(encodeur.encode(motDePasse));
            utilisateurs.save(compte);
        });
        log.warn("Console éditeur créée pour {}. Retirez PLATFORM_ADMIN_PASSWORD de la configuration.", email);
    }

    private static String motDePasseAleatoire() {
        byte[] octets = new byte[15];
        new SecureRandom().nextBytes(octets);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(octets);
    }
}
