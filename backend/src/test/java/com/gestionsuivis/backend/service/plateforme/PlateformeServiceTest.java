package com.gestionsuivis.backend.service.plateforme;

import com.gestionsuivis.backend.config.ExecuteurOrganisation;
import com.gestionsuivis.backend.dto.plateforme.PlateformeDto;
import com.gestionsuivis.backend.entity.Organisation;
import com.gestionsuivis.backend.entity.ParametresPlateforme;
import com.gestionsuivis.backend.entity.Role;
import com.gestionsuivis.backend.entity.RolePlateforme;
import com.gestionsuivis.backend.entity.Utilisateur;
import com.gestionsuivis.backend.exception.AccesInterditException;
import com.gestionsuivis.backend.repository.FactureRepository;
import com.gestionsuivis.backend.repository.OrganisationRepository;
import com.gestionsuivis.backend.repository.ParametresPlateformeRepository;
import com.gestionsuivis.backend.repository.UtilisateurRepository;
import com.gestionsuivis.backend.security.UtilisateurCourant;
import com.gestionsuivis.backend.service.AuditService;
import com.gestionsuivis.backend.service.compte.ReinitialisationService;
import com.gestionsuivis.backend.support.Donnees;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.transaction.PlatformTransactionManager;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Contrôle d'accès de la console éditeur (Mockito, sans base) : seuls les comptes
 * {@code super_admin} de l'organisation éditeur y accèdent, et chaque action vérifie
 * leur rôle dans l'équipe ({@code super_admin}, {@code support}, {@code finance}).
 */
class PlateformeServiceTest {

    private final OrganisationService organisationService = mock(OrganisationService.class);
    private final OrganisationRepository organisations = mock(OrganisationRepository.class);
    private final UtilisateurRepository utilisateurs = mock(UtilisateurRepository.class);
    private final ParametresPlateformeRepository parametres = mock(ParametresPlateformeRepository.class);
    private final UtilisateurCourant courant = mock(UtilisateurCourant.class);
    private final AuditService audit = mock(AuditService.class);
    private final PlateformeService service = new PlateformeService(organisationService, organisations,
            utilisateurs, mock(FactureRepository.class), parametres, mock(ReinitialisationService.class),
            new ExecuteurOrganisation(mock(PlatformTransactionManager.class)), courant, audit,
            new BCryptPasswordEncoder(4), Clock.fixed(Instant.parse("2026-12-01T10:00:00Z"), ZoneOffset.UTC));

    private final ParametresPlateforme reglages = new ParametresPlateforme();
    private Organisation editeur;

    @BeforeEach
    void initialiser() {
        editeur = new Organisation();
        editeur.setId(Donnees.ORGANISATION);
        editeur.setSlug("editeur");
        editeur.setNom("Éditeur");
        editeur.setPlateforme(true);
        when(organisations.findById(Donnees.ORGANISATION)).thenReturn(Optional.of(editeur));
        when(organisationService.parametres()).thenReturn(reglages);
    }

    private Utilisateur connecter(Role role, RolePlateforme rolePlateforme) {
        Utilisateur u = Donnees.utilisateur("Equipe " + role, role);
        u.setRolePlateforme(rolePlateforme);
        when(utilisateurs.findById(u.getId())).thenReturn(Optional.of(u));
        when(courant.obtenir()).thenReturn(Donnees.connecte(u));
        return u;
    }

    @ParameterizedTest
    @EnumSource(value = Role.class, names = {"ADMIN", "MANAGER", "EMPLOYE"})
    void rolesDesOrganisationsClientes_refuses(Role role) {
        connecter(role, null);

        assertThatThrownBy(service::lireParametres)
                .isInstanceOf(AccesInterditException.class)
                .hasMessageContaining("équipe éditeur");
        assertThatThrownBy(service::organisations).isInstanceOf(AccesInterditException.class);
    }

    @Test
    void superAdminHorsDeLOrganisationEditeur_refuse() {
        editeur.setPlateforme(false);
        connecter(Role.SUPER_ADMIN, RolePlateforme.SUPER_ADMIN);

        assertThatThrownBy(service::lireParametres).isInstanceOf(AccesInterditException.class);
    }

    @Test
    void superAdminSansRoleDEquipe_refuse() {
        connecter(Role.SUPER_ADMIN, null);

        assertThatThrownBy(service::lireParametres).isInstanceOf(AccesInterditException.class);
    }

    @ParameterizedTest
    @EnumSource(RolePlateforme.class)
    void touteLEquipe_litLesParametres(RolePlateforme rolePlateforme) {
        connecter(Role.SUPER_ADMIN, rolePlateforme);

        assertThat(service.lireParametres()).isNotNull();
    }

    @ParameterizedTest
    @EnumSource(value = RolePlateforme.class, names = {"SUPPORT", "FINANCE"})
    void supportEtFinance_neModifientNiParametresNiOrganisations(RolePlateforme rolePlateforme) {
        connecter(Role.SUPER_ADMIN, rolePlateforme);

        assertThatThrownBy(() -> service.modifierParametres(parametresNommes("Nouveau nom")))
                .isInstanceOf(AccesInterditException.class);
        assertThatThrownBy(() -> service.supprimerOrganisation(UUID.randomUUID()))
                .isInstanceOf(AccesInterditException.class);
        verify(parametres, never()).save(any());
        verify(organisationService, never()).supprimer(any());
    }

    @Test
    void superAdmin_modifieLesParametresEtJournalise() {
        Utilisateur u = connecter(Role.SUPER_ADMIN, RolePlateforme.SUPER_ADMIN);

        PlateformeDto.Parametres reponse = service.modifierParametres(parametresNommes("  Nouveau nom  "));

        assertThat(reglages.getNom()).isEqualTo("Nouveau nom");
        assertThat(reponse).isNotNull();
        verify(parametres).save(reglages);
        verify(audit).journaliser(u.getId(), "updated", "platform_settings", null);
    }

    @Test
    void superAdmin_supprimeUneOrganisationEtJournalise() {
        Utilisateur u = connecter(Role.SUPER_ADMIN, RolePlateforme.SUPER_ADMIN);
        UUID client = UUID.randomUUID();

        service.supprimerOrganisation(client);

        verify(organisationService).supprimer(client);
        verify(audit).journaliser(u.getId(), "deleted", "organization", client);
    }

    private static PlateformeDto.Parametres parametresNommes(String nom) {
        return new PlateformeDto.Parametres(nom, null, null, null, null, null, null, null);
    }
}
