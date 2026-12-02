package com.gestionsuivis.backend.service.plateforme;

import com.gestionsuivis.backend.config.ExecuteurOrganisation;
import com.gestionsuivis.backend.dto.organisation.OrganisationDto;
import com.gestionsuivis.backend.entity.Facture;
import com.gestionsuivis.backend.entity.Organisation;
import com.gestionsuivis.backend.entity.ParametresPlateforme;
import com.gestionsuivis.backend.entity.Plan;
import com.gestionsuivis.backend.entity.Role;
import com.gestionsuivis.backend.entity.StatutOrganisation;
import com.gestionsuivis.backend.entity.StatutProjet;
import com.gestionsuivis.backend.entity.Utilisateur;
import com.gestionsuivis.backend.exception.AccesInterditException;
import com.gestionsuivis.backend.exception.RequeteInvalideException;
import com.gestionsuivis.backend.exception.RessourceIntrouvableException;
import com.gestionsuivis.backend.repository.FactureRepository;
import com.gestionsuivis.backend.repository.OrganisationRepository;
import com.gestionsuivis.backend.repository.ParametresPlateformeRepository;
import com.gestionsuivis.backend.repository.ProjetRepository;
import com.gestionsuivis.backend.repository.UtilisateurRepository;
import com.gestionsuivis.backend.security.ControleAcces;
import com.gestionsuivis.backend.security.UtilisateurConnecte;
import com.gestionsuivis.backend.security.UtilisateurCourant;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.text.Normalizer;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

/**
 * Organisations clientes : profil et abonnement vus par leur administrateur, création (inscription
 * d'une entreprise ou console éditeur) et suppression. Les méthodes ne sont pas transactionnelles :
 * chaque accès à une organisation ouvre sa propre transaction ({@link ExecuteurOrganisation}).
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class OrganisationService {

    static final int SIEGES_ESSAI = 10;

    private final OrganisationRepository organisations;
    private final UtilisateurRepository utilisateurs;
    private final ProjetRepository projets;
    private final FactureRepository factures;
    private final ParametresPlateformeRepository parametres;
    private final ExecuteurOrganisation executeur;
    private final ControleAcces controle;
    private final UtilisateurCourant utilisateurCourant;
    private final PasswordEncoder encodeur;
    private final EntityManager em;
    private final Clock horloge;

    // ---------------------------------------------------------------- administrateur client

    public OrganisationDto.Reponse laMienne() {
        return versDto(mienne());
    }

    public OrganisationDto.Reponse modifier(OrganisationDto.Modifier requete) {
        UtilisateurConnecte u = admin();
        Organisation organisation = executeur.ecrire(u.organisationId(), () -> {
            Organisation o = charger(u.organisationId());
            if (requete.name() != null) {
                o.setNom(requete.name().trim());
            }
            if (requete.contactEmail() != null) {
                o.setEmailContact(vide(requete.contactEmail()));
            }
            if (requete.country() != null) {
                o.setPays(vide(requete.country()));
            }
            if (requete.website() != null) {
                o.setSiteWeb(vide(requete.website()));
            }
            return o;
        });
        return versDto(organisation);
    }

    /** Le plan n'est appliqué qu'après validation par l'éditeur (aucun paiement en ligne). */
    public OrganisationDto.Reponse demanderPlan(Plan plan) {
        UtilisateurConnecte u = admin();
        Organisation organisation = executeur.ecrire(u.organisationId(), () -> {
            Organisation o = charger(u.organisationId());
            o.setPlanDemande(plan == o.getPlan() ? null : plan);
            return o;
        });
        return versDto(organisation);
    }

    public List<OrganisationDto.FactureReponse> mesFactures() {
        Organisation organisation = mienne();
        return factures.findByOrganisationIdOrderByEmiseLeDesc(organisation.getId()).stream()
                .map(f -> versDto(f, organisation.getNom())).toList();
    }

    /** Suppression définitive par un administrateur, confirmée par son mot de passe. */
    public void supprimerLaMienne(String motDePasse) {
        UtilisateurConnecte u = admin();
        String hash = executeur.lire(u.organisationId(), () -> utilisateurs.findById(u.id()))
                .map(Utilisateur::getMotDePasseHash).orElseThrow(AccesInterditException::new);
        if (!encodeur.matches(motDePasse, hash)) {
            throw new RequeteInvalideException("password", "Le mot de passe est incorrect.");
        }
        supprimer(u.organisationId());
    }

    // ---------------------------------------------------------------- création, suppression

    /** Inscription libre d'une entreprise, si l'éditeur l'autorise. */
    public OrganisationDto.EntrepriseInscrite inscrire(OrganisationDto.InscrireEntreprise requete) {
        if (!parametres().isInscriptionEntreprise()) {
            throw new AccesInterditException("L'inscription des entreprises est fermée. Contactez le support.");
        }
        Organisation organisation = creer(requete.company(), null, Plan.PRO, SIEGES_ESSAI, requete.name(),
                requete.email(), encodeur.encode(requete.password())).organisation();
        return new OrganisationDto.EntrepriseInscrite(organisation.getSlug(), organisation.getNom());
    }

    record Creation(Organisation organisation, Utilisateur administrateur) {
    }

    /** Organisation en essai et son premier administrateur ; rien n'est conservé si l'une échoue. */
    Creation creer(String nom, String pays, Plan plan, int sieges, String nomAdmin, String email, String hash) {
        Organisation organisation = new Organisation();
        organisation.setNom(nom.trim());
        organisation.setSlug(slugLibre(nom));
        organisation.setPays(vide(pays));
        organisation.setPlan(plan);
        organisation.setSieges(sieges);
        organisation.setStatut(StatutOrganisation.ESSAI);
        organisation.setEmailContact(email.trim().toLowerCase(Locale.ROOT));
        organisation.setDateRenouvellement(LocalDate.now(horloge).plusDays(parametres().getJoursEssai()));
        Organisation creee = organisations.saveAndFlush(organisation);
        try {
            Utilisateur admin = executeur.ecrire(creee.getId(), () -> {
                Utilisateur utilisateur = new Utilisateur();
                utilisateur.setNom(nomAdmin.trim());
                utilisateur.setEmail(email.trim().toLowerCase(Locale.ROOT));
                utilisateur.setRole(Role.ADMIN);
                utilisateur.setActif(true);
                utilisateur.setMotDePasseHash(hash);
                return utilisateurs.saveAndFlush(utilisateur);
            });
            log.info("Organisation {} créée", creee.getId());
            return new Creation(creee, admin);
        } catch (RuntimeException e) {
            organisations.deleteById(creee.getId());
            throw e;
        }
    }

    /**
     * Supprime une organisation cliente et toutes ses données. L'ordre est imposé par les clés
     * {@code ON DELETE RESTRICT} (activités et projets avant les utilisateurs) ; chaque requête
     * porte explicitement l'organisation.
     */
    void supprimer(UUID id) {
        Organisation organisation = charger(id);
        if (organisation.isPlateforme()) {
            throw new AccesInterditException("L'organisation de l'éditeur ne peut pas être supprimée.");
        }
        executeur.ecrire(id, () -> {
            for (String table : List.of("activities", "projects")) {
                em.createNativeQuery("delete from " + table + " where organization_id = :id")
                        .setParameter("id", id).executeUpdate();
            }
            em.createNativeQuery("delete from organizations where id = :id").setParameter("id", id).executeUpdate();
        });
        log.warn("Organisation {} supprimée définitivement", id);
    }

    // ---------------------------------------------------------------- utilitaires

    public ParametresPlateforme parametres() {
        return parametres.findById(ParametresPlateforme.ID).orElseGet(ParametresPlateforme::new);
    }

    Organisation charger(UUID id) {
        return organisations.findById(id).orElseThrow(() -> new RessourceIntrouvableException("Organisation introuvable."));
    }

    private Organisation mienne() {
        return charger(admin().organisationId());
    }

    private UtilisateurConnecte admin() {
        UtilisateurConnecte u = utilisateurCourant.obtenir();
        controle.verifierAdmin(u);
        return u;
    }

    OrganisationDto.Reponse versDto(Organisation o) {
        return executeur.lire(o.getId(), () -> {
            Utilisateur proprietaire = utilisateurs.findFirstByRoleOrderByDateCreationAsc(Role.ADMIN).orElse(null);
            return new OrganisationDto.Reponse(o.getId(), o.getNom(), o.getSlug(), o.getPlan(), o.getPlanDemande(),
                    o.getStatut(), o.getSieges(), utilisateurs.countByActifTrue(), revenuMensuel(o),
                    projets.countByStatut(StatutProjet.EN_COURS),
                    proprietaire == null ? null : proprietaire.getNom(),
                    proprietaire == null ? null : proprietaire.getEmail(),
                    o.getPays(), o.getEmailContact(), o.getSiteWeb(), o.getDateCreation(), o.getDateRenouvellement());
        });
    }

    static int revenuMensuel(Organisation o) {
        return o.getStatut() == StatutOrganisation.ACTIVE ? o.getPlan().prixMensuel() : 0;
    }

    static OrganisationDto.FactureReponse versDto(Facture f, String nomOrganisation) {
        return new OrganisationDto.FactureReponse(f.getId(), f.getNumero(), f.getOrganisationId(), nomOrganisation,
                f.getPlan(), f.getMontant(), f.getStatut(), f.getEmiseLe(), f.getEcheance(), f.getPayeeLe());
    }

    private String slugLibre(String nom) {
        String base = Normalizer.normalize(nom, Normalizer.Form.NFD).replaceAll("\\p{M}+", "")
                .toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("(^-+|-+$)", "");
        if (base.isEmpty()) {
            base = "organisation";
        }
        base = base.substring(0, Math.min(base.length(), 80));
        String slug = base;
        for (int i = 2; organisations.existsBySlugIgnoreCase(slug); i++) {
            slug = base + "-" + i;
        }
        return slug;
    }

    private static String vide(String texte) {
        return texte == null || texte.isBlank() ? null : texte.trim();
    }
}
