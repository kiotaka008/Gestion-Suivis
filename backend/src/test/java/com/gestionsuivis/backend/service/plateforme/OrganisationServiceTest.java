package com.gestionsuivis.backend.service.plateforme;

import com.gestionsuivis.backend.config.ExecuteurOrganisation;
import com.gestionsuivis.backend.dto.organisation.OrganisationDto;
import com.gestionsuivis.backend.entity.Organisation;
import com.gestionsuivis.backend.entity.Plan;
import com.gestionsuivis.backend.entity.Role;
import com.gestionsuivis.backend.entity.Utilisateur;
import com.gestionsuivis.backend.exception.AccesInterditException;
import com.gestionsuivis.backend.exception.RequeteInvalideException;
import com.gestionsuivis.backend.repository.ActiviteRepository;
import com.gestionsuivis.backend.repository.FactureRepository;
import com.gestionsuivis.backend.repository.OrganisationRepository;
import com.gestionsuivis.backend.repository.ParametresPlateformeRepository;
import com.gestionsuivis.backend.repository.ProjetRepository;
import com.gestionsuivis.backend.repository.UtilisateurRepository;
import com.gestionsuivis.backend.security.ControleAcces;
import com.gestionsuivis.backend.security.UtilisateurCourant;
import com.gestionsuivis.backend.support.Donnees;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.PlatformTransactionManager;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Organisation vue par son administrateur (Mockito, sans base) : profil, abonnement,
 * factures et suppression sont réservés au rôle {@code admin}.
 */
class OrganisationServiceTest {

    private static final String MOT_DE_PASSE = "MotDePasse@2026";

    private final OrganisationRepository organisations = mock(OrganisationRepository.class);
    private final UtilisateurRepository utilisateurs = mock(UtilisateurRepository.class);
    private final FactureRepository factures = mock(FactureRepository.class);
    private final UtilisateurCourant courant = mock(UtilisateurCourant.class);
    private final EntityManager em = mock(EntityManager.class);
    private final PasswordEncoder encodeur = new BCryptPasswordEncoder(4);
    private final OrganisationService service = new OrganisationService(organisations, utilisateurs,
            mock(ProjetRepository.class), factures, mock(ParametresPlateformeRepository.class),
            new ExecuteurOrganisation(mock(PlatformTransactionManager.class)),
            new ControleAcces(mock(ProjetRepository.class), mock(ActiviteRepository.class)), courant, encodeur, em,
            Clock.fixed(Instant.parse("2026-12-01T10:00:00Z"), ZoneOffset.UTC));

    private Organisation organisation;

    @BeforeEach
    void initialiser() {
        organisation = new Organisation();
        organisation.setId(Donnees.ORGANISATION);
        organisation.setSlug("demo-corp");
        organisation.setNom("Demo Corp");
        when(organisations.findById(Donnees.ORGANISATION)).thenReturn(Optional.of(organisation));
    }

    private Utilisateur connecter(Role role) {
        Utilisateur u = Donnees.utilisateur("Compte " + role, role);
        u.setMotDePasseHash(encodeur.encode(MOT_DE_PASSE));
        when(utilisateurs.findById(u.getId())).thenReturn(Optional.of(u));
        when(courant.obtenir()).thenReturn(Donnees.connecte(u));
        return u;
    }

    @ParameterizedTest
    @EnumSource(value = Role.class, names = {"MANAGER", "EMPLOYE"})
    void horsAdministrateur_aucuneActionSurLOrganisation(Role role) {
        connecter(role);

        assertThatThrownBy(service::laMienne).isInstanceOf(AccesInterditException.class);
        assertThatThrownBy(() -> service.modifier(new OrganisationDto.Modifier("Pirate", null, null, null)))
                .isInstanceOf(AccesInterditException.class);
        assertThatThrownBy(() -> service.demanderPlan(Plan.PRO)).isInstanceOf(AccesInterditException.class);
        assertThatThrownBy(service::mesFactures).isInstanceOf(AccesInterditException.class);
        assertThatThrownBy(() -> service.supprimerLaMienne(MOT_DE_PASSE)).isInstanceOf(AccesInterditException.class);
        verify(factures, never()).findByOrganisationIdOrderByEmiseLeDesc(any());
    }

    @Test
    void administrateur_suppressionRefuseeAvecUnMauvaisMotDePasse() {
        connecter(Role.ADMIN);

        assertThatThrownBy(() -> service.supprimerLaMienne("mauvais-mdp"))
                .isInstanceOf(RequeteInvalideException.class)
                .hasMessageContaining("mot de passe");
        verify(em, never()).createNativeQuery(any());
    }

    @Test
    void organisationEditeur_neSeSupprimePas() {
        organisation.setPlateforme(true);
        UUID id = organisation.getId();

        assertThatThrownBy(() -> service.supprimer(id)).isInstanceOf(AccesInterditException.class);
        verify(em, never()).createNativeQuery(any());
    }
}
