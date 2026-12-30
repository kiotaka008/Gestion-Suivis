package com.gestionsuivis.backend.service;

import com.gestionsuivis.backend.dto.PageResponse;
import com.gestionsuivis.backend.dto.utilisateur.CreerUtilisateurRequest;
import com.gestionsuivis.backend.dto.utilisateur.ModifierProfilRequest;
import com.gestionsuivis.backend.dto.utilisateur.ModifierUtilisateurRequest;
import com.gestionsuivis.backend.dto.utilisateur.UtilisateurResponse;
import com.gestionsuivis.backend.entity.Organisation;
import com.gestionsuivis.backend.entity.Projet;
import com.gestionsuivis.backend.entity.Role;
import com.gestionsuivis.backend.entity.RoleMembreProjet;
import com.gestionsuivis.backend.entity.Utilisateur;
import com.gestionsuivis.backend.exception.AccesInterditException;
import com.gestionsuivis.backend.exception.ConflitMetierException;
import com.gestionsuivis.backend.exception.RequeteInvalideException;
import com.gestionsuivis.backend.exception.RessourceIntrouvableException;
import com.gestionsuivis.backend.mapper.UtilisateurMapper;
import com.gestionsuivis.backend.repository.ActiviteRepository;
import com.gestionsuivis.backend.repository.ConversationIaRepository;
import com.gestionsuivis.backend.repository.NotificationRepository;
import com.gestionsuivis.backend.repository.OrganisationRepository;
import com.gestionsuivis.backend.repository.ProjetRepository;
import com.gestionsuivis.backend.repository.SpecificationsUtilisateur;
import com.gestionsuivis.backend.repository.UtilisateurRepository;
import com.gestionsuivis.backend.security.ControleAcces;
import com.gestionsuivis.backend.security.UtilisateurCourant;
import com.gestionsuivis.backend.security.UtilisateurConnecte;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.UUID;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * Gestion des utilisateurs de l'organisation : consultation selon le périmètre,
 * création, modification, activation, désactivation et suppression (ADMIN), profil personnel.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class UtilisateurService {

    private final UtilisateurRepository utilisateurs;
    private final ProjetRepository projets;
    private final ActiviteRepository activites;
    private final ConversationIaRepository conversations;
    private final NotificationRepository notifications;
    private final PasswordEncoder encodeur;
    private final UtilisateurMapper mapper;
    private final ControleAcces controle;
    private final UtilisateurCourant utilisateurCourant;
    private final AuditService audit;
    private final ServiceEmailsEquipe emailsEquipe;
    /** Verrou de l'organisation : garantie d'au moins un administrateur actif (AUD-002, S5). */
    private final OrganisationRepository organisations;

    @Transactional(readOnly = true)
    public PageResponse<UtilisateurResponse> lister(String recherche, Role role, Boolean actif, Pageable pageable) {
        UtilisateurConnecte u = utilisateurCourant.obtenir();
        if (u.estEmploye()) {
            throw new AccesInterditException("La liste des utilisateurs est réservée aux administrateurs et responsables.");
        }
        return PageResponse.de(utilisateurs.findAll(
                SpecificationsUtilisateur.visiblesPar(u)
                        .and(SpecificationsUtilisateur.filtres(recherche, role, actif)),
                pageable), mapper::versDto);
    }

    @Transactional(readOnly = true)
    public UtilisateurResponse obtenir(UUID id) {
        Utilisateur cible = charger(id);
        controle.verifierVoirUtilisateur(utilisateurCourant.obtenir(), cible);
        return mapper.versDto(cible);
    }

    @Transactional
    public UtilisateurResponse creer(CreerUtilisateurRequest requete) {
        UtilisateurConnecte u = utilisateurCourant.obtenir();
        controle.verifierAdmin(u);
        refuserRoleEditeur(requete.role());
        String email = AuthService.normaliser(requete.email());
        if (utilisateurs.existsByEmailIgnoreCase(email)) {
            throw new ConflitMetierException("Cet email est déjà utilisé.");
        }
        if (requete.isActive() == null || requete.isActive()) {
            verifierSieges(u);
        }
        Utilisateur utilisateur = new Utilisateur();
        utilisateur.setNom(requete.name().trim());
        utilisateur.setEmail(email);
        utilisateur.setRole(requete.role());
        String motDePasseInitial = requete.password() == null || requete.password().isBlank()
                ? genererMotDePasseAleatoire()
                : requete.password();
        utilisateur.setMotDePasseHash(encodeur.encode(motDePasseInitial));
        utilisateur.setActif(requete.isActive() == null || requete.isActive());
        Projet projetAssigne = null;
        if (requete.projectId() != null) {
            projetAssigne = projets.findById(requete.projectId())
                    .orElseThrow(() -> new RequeteInvalideException("projectId", "Projet introuvable."));
        }
        Utilisateur enregistre = utilisateurs.saveAndFlush(utilisateur);
        if (projetAssigne != null && projetAssigne.ajouterMembre(enregistre, RoleMembreProjet.MEMBRE)) {
            audit.journaliser(u.id(), "member_added", AuditService.PROJET, projetAssigne.getId(),
                    AuditService.details(AuditService.CLE_MEMBRE, enregistre.getId()));
        }
        audit.journaliser(u.id(), "created", AuditService.UTILISATEUR, enregistre.getId());
        log.info("Utilisateur {} créé avec le rôle {}", enregistre.getId(), enregistre.getRole());
        emailsEquipe.inviter(enregistre);
        if (projetAssigne != null) {
            emailsEquipe.affecter(projetAssigne, enregistre, false);
        }
        return mapper.versDto(enregistre);
    }

    @Transactional
    public UtilisateurResponse modifier(UUID id, ModifierUtilisateurRequest requete) {
        UtilisateurConnecte u = utilisateurCourant.obtenir();
        controle.verifierAdmin(u);
        // Rôle envoyé : il peut retirer un administrateur. Verrou de l'organisation AVANT toute
        // lecture de l'utilisateur ciblé, pour décider sur des données à jour (S5).
        Utilisateur utilisateur;
        if (requete.role() != null) {
            verrouillerOrganisation(u);
            utilisateur = chargerApresVerrou(id, u);
        } else {
            utilisateur = charger(id);
        }
        // Noms des champs modifiés uniquement (jamais l'email ni les autres valeurs).
        List<String> champs = new ArrayList<>();
        AuditService.siModifie(champs, "name", utilisateur.getNom(), requete.name() == null ? null : requete.name().trim());
        if (requete.email() != null && !requete.email().trim().equalsIgnoreCase(utilisateur.getEmail())) {
            champs.add("email");
        }
        AuditService.siModifie(champs, "role", utilisateur.getRole(), requete.role());
        if (requete.avatarUrl() != null && !Objects.equals(utilisateur.getAvatarUrl(), vide(requete.avatarUrl()))) {
            champs.add("avatarUrl");
        }
        if (requete.name() != null) {
            utilisateur.setNom(requete.name().trim());
        }
        if (requete.email() != null) {
            changerEmail(utilisateur, requete.email());
        }
        if (requete.role() != null && requete.role() != utilisateur.getRole()) {
            changerRole(utilisateur, requete.role());
        }
        if (requete.avatarUrl() != null) {
            utilisateur.setAvatarUrl(vide(requete.avatarUrl()));
        }
        audit.journaliser(u.id(), "updated", AuditService.UTILISATEUR, id, Map.of(AuditService.CLE_CHAMPS, champs));
        return mapper.versDto(utilisateur);
    }

    @Transactional
    public void activer(UUID id) {
        UtilisateurConnecte u = utilisateurCourant.obtenir();
        controle.verifierAdmin(u);
        Utilisateur utilisateur = charger(id);
        if (!utilisateur.isActif()) {
            verifierSieges(u);
        }
        utilisateur.setActif(true);
        audit.journaliser(u.id(), "activated", AuditService.UTILISATEUR, id);
    }

    @Transactional
    public void desactiver(UUID id) {
        UtilisateurConnecte u = utilisateurCourant.obtenir();
        controle.verifierAdmin(u);
        if (u.id().equals(id)) {
            throw new ConflitMetierException("Vous ne pouvez pas désactiver votre propre compte.");
        }
        verrouillerOrganisation(u);
        Utilisateur utilisateur = chargerApresVerrou(id, u);
        if (utilisateur.getRole() == Role.ADMIN && utilisateur.isActif() && dernierAdministrateurActif()) {
            throw new ConflitMetierException("Impossible de désactiver le dernier administrateur actif.");
        }
        utilisateur.setActif(false);
        audit.journaliser(u.id(), "deactivated", AuditService.UTILISATEUR, id);
    }

    /**
     * Suppression définitive (ADMIN). Refusée si l'utilisateur est encore chef de
     * projet, affecté à des activités ou propriétaire de conversations : il faut
     * alors le désactiver ({@code projects.owner_id} et {@code activities.assignee_id}
     * sont en {@code ON DELETE RESTRICT}).
     */
    @Transactional
    public void supprimer(UUID id) {
        UtilisateurConnecte u = utilisateurCourant.obtenir();
        controle.verifierAdmin(u);
        if (u.id().equals(id)) {
            throw new ConflitMetierException("Vous ne pouvez pas supprimer votre propre compte.");
        }
        verrouillerOrganisation(u);
        Utilisateur utilisateur = chargerApresVerrou(id, u);
        if (utilisateur.getRole() == Role.ADMIN && utilisateur.isActif() && dernierAdministrateurActif()) {
            throw new ConflitMetierException("Impossible de supprimer le dernier administrateur actif.");
        }
        if (projets.existsByChefDeProjetId(id) || activites.countByResponsableId(id) > 0
                || conversations.existsByProprietaireId(id)) {
            throw new ConflitMetierException("Cet utilisateur est chef de projet, affecté à des activités "
                    + "ou possède des conversations : désactivez-le plutôt que de le supprimer.");
        }
        projets.findByMembresUtilisateurId(id).forEach(projet -> projet.retirerMembre(id));
        notifications.supprimerParDestinataire(id);
        utilisateurs.delete(utilisateur);
        utilisateurs.flush();
        audit.journaliser(u.id(), "deleted", AuditService.UTILISATEUR, id);
        log.info("Utilisateur {} supprimé", id);
    }

    // ---------------------------------------------------------------- profil

    @Transactional
    public UtilisateurResponse modifierProfil(ModifierProfilRequest requete) {
        Utilisateur utilisateur = charger(utilisateurCourant.obtenir().id());
        if (requete.name() != null) {
            utilisateur.setNom(requete.name().trim());
        }
        if (requete.email() != null) {
            changerEmail(utilisateur, requete.email());
        }
        if (requete.avatarUrl() != null) {
            utilisateur.setAvatarUrl(vide(requete.avatarUrl()));
        }
        return mapper.versDto(utilisateur);
    }

    // ---------------------------------------------------------------- utilitaires

    Utilisateur charger(UUID id) {
        return utilisateurs.findById(id).orElseThrow(() -> new RessourceIntrouvableException("Utilisateur", id));
    }

    /**
     * Verrouille l'organisation de l'administrateur connecté jusqu'à la fin de la transaction.
     * Sérialise les opérations qui peuvent retirer un administrateur actif (désactivation,
     * changement de rôle, suppression) : sans ce verrou, deux transactions simultanées comptent
     * chacune deux administrateurs actifs et peuvent retirer les droits des deux. À appeler AVANT
     * de charger l'utilisateur ciblé et de compter : les requêtes suivantes voient alors les
     * opérations validées par la transaction précédente.
     */
    private void verrouillerOrganisation(UtilisateurConnecte u) {
        organisations.verrouiller(u.organisationId())
                .orElseThrow(() -> new RessourceIntrouvableException("Organisation", u.organisationId()));
    }

    /**
     * Utilisateur ciblé, chargé après le verrou de l'organisation (jamais une entité lue avant), et
     * appartenant à l'organisation de l'administrateur (même réponse 404 qu'un compte inexistant).
     */
    private Utilisateur chargerApresVerrou(UUID id, UtilisateurConnecte u) {
        Utilisateur utilisateur = charger(id);
        if (!u.organisationId().equals(utilisateur.getOrganisationId())) {
            throw new RessourceIntrouvableException("Utilisateur", id);
        }
        return utilisateur;
    }

    private void changerEmail(Utilisateur utilisateur, String nouvelEmail) {
        String email = AuthService.normaliser(nouvelEmail);
        if (!email.equalsIgnoreCase(utilisateur.getEmail())
                && utilisateurs.existsByEmailIgnoreCaseAndIdNot(email, utilisateur.getId())) {
            throw new ConflitMetierException("Cet email est déjà utilisé.");
        }
        utilisateur.setEmail(email);
    }

    private void changerRole(Utilisateur utilisateur, Role nouveauRole) {
        refuserRoleEditeur(nouveauRole);
        if (utilisateur.getRole() == Role.ADMIN && utilisateur.isActif() && dernierAdministrateurActif()) {
            throw new ConflitMetierException("Impossible de retirer le rôle du dernier administrateur actif.");
        }
        utilisateur.setRole(nouveauRole);
    }

    private boolean dernierAdministrateurActif() {
        return utilisateurs.countByRoleAndActifTrue(Role.ADMIN) <= 1;
    }

    /** Le rôle de l'équipe éditeur ne peut pas être donné depuis une organisation cliente. */
    private static final SecureRandom ALEATOIRE = new SecureRandom();

    private static String genererMotDePasseAleatoire() {
        byte[] octets = new byte[32];
        ALEATOIRE.nextBytes(octets);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(octets);
    }

    private static void refuserRoleEditeur(Role role) {
        if (role == Role.SUPER_ADMIN) {
            throw new AccesInterditException("Ce rôle est réservé à l'équipe éditeur.");
        }
    }

    /** Verrouille l'organisation : deux créations simultanées ne dépassent pas le nombre de sièges. */
    private void verifierSieges(UtilisateurConnecte u) {
        organisations.verrouiller(u.organisationId())
                .ifPresent(o -> verifierSieges(o, utilisateurs.countByActifTrue()));
    }

    static void verifierSieges(Organisation organisation, long actifs) {
        if (actifs >= organisation.getSieges()) {
            throw new ConflitMetierException("Tous les sièges de l'abonnement sont utilisés ("
                    + organisation.getSieges() + "). Désactivez un compte ou changez de plan.");
        }
    }

    private static String vide(String texte) {
        return texte == null || texte.isBlank() ? null : texte.trim();
    }
}
