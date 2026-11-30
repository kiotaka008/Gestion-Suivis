package com.gestionsuivis.backend.service.compte;

import com.gestionsuivis.backend.config.ExecuteurOrganisation;
import com.gestionsuivis.backend.entity.JetonReinitialisation;
import com.gestionsuivis.backend.entity.Organisation;
import com.gestionsuivis.backend.entity.Role;
import com.gestionsuivis.backend.entity.StatutOrganisation;
import com.gestionsuivis.backend.entity.Utilisateur;
import com.gestionsuivis.backend.exception.RequeteInvalideException;
import com.gestionsuivis.backend.repository.JetonReinitialisationRepository;
import com.gestionsuivis.backend.repository.OrganisationRepository;
import com.gestionsuivis.backend.repository.UtilisateurRepository;
import com.gestionsuivis.backend.service.AuditService;
import com.gestionsuivis.backend.support.Donnees;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.transaction.PlatformTransactionManager;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Mot de passe oublié : jeton haché, usage unique, sessions fermées, aucune fuite d'existence. */
class ReinitialisationServiceTest {

    private static final Instant MAINTENANT = Instant.parse("2026-11-30T10:00:00Z");

    private final JetonReinitialisationRepository jetons = mock(JetonReinitialisationRepository.class);
    private final UtilisateurRepository utilisateurs = mock(UtilisateurRepository.class);
    private final OrganisationRepository organisations = mock(OrganisationRepository.class);
    private final ServiceEmail emails = mock(ServiceEmail.class);
    private final BCryptPasswordEncoder encodeur = new BCryptPasswordEncoder(4);
    private final ReinitialisationService service = new ReinitialisationService(jetons, utilisateurs, organisations,
            new ExecuteurOrganisation(mock(PlatformTransactionManager.class)), encodeur, emails,
            mock(AuditService.class), Clock.fixed(MAINTENANT, ZoneOffset.UTC),
            new MockEnvironment().withProperty("FRONTEND_URL", "https://app.exemple.com/"));

    private final Utilisateur compte = Donnees.utilisateur("Agathe", Role.EMPLOYE);
    private final Organisation organisation = new Organisation();

    @BeforeEach
    void initialiser() {
        organisation.setId(Donnees.ORGANISATION);
        organisation.setNom("Demo Corp");
        when(organisations.findAll()).thenReturn(List.of(organisation));
        when(utilisateurs.findByEmailIgnoreCase(compte.getEmail())).thenReturn(Optional.of(compte));
        when(utilisateurs.findById(compte.getId())).thenReturn(Optional.of(compte));
    }

    @Test
    void demande_envoieUnLienEtNeStockeQueLeHachage() {
        service.traiterDemande("  " + compte.getEmail().toUpperCase() + " ");

        ArgumentCaptor<JetonReinitialisation> enregistre = ArgumentCaptor.forClass(JetonReinitialisation.class);
        ArgumentCaptor<String> texte = ArgumentCaptor.forClass(String.class);
        verify(jetons).invalider(compte.getId(), MAINTENANT);
        verify(jetons).save(enregistre.capture());
        verify(emails).envoyerMaintenant(eq(compte.getEmail()), any(), texte.capture());
        String jeton = texte.getValue().replaceAll("(?s).*https://app\\.exemple\\.com/reset-password#token=(\\S+).*", "$1");
        assertThat(jeton).hasSize(43);
        assertThat(enregistre.getValue().getHache()).isEqualTo(ReinitialisationService.hacher(jeton)).isNotEqualTo(jeton);
        assertThat(enregistre.getValue().getExpiration()).isEqualTo(MAINTENANT.plusSeconds(1800));
    }

    @Test
    void demande_compteInconnuInactifOuSuspendu_aucunEmail() {
        service.traiterDemande("inconnu@exemple.com");
        compte.setActif(false);
        service.traiterDemande(compte.getEmail());
        compte.setActif(true);
        organisation.setStatut(StatutOrganisation.SUSPENDUE);
        service.traiterDemande(compte.getEmail());

        verify(emails, never()).envoyerMaintenant(any(), any(), any());
        verify(jetons, never()).save(any());
    }

    @Test
    void reinitialisation_changeLeMotDePasseFermeLesSessionsEtConfirmeParEmail() {
        JetonReinitialisation jeton = jeton();
        when(jetons.consommer(jeton.getId(), MAINTENANT)).thenReturn(1);

        service.reinitialiser("jeton-recu", "NouveauMotDePasse1");

        assertThat(encodeur.matches("NouveauMotDePasse1", compte.getMotDePasseHash())).isTrue();
        assertThat(compte.getVersionJeton()).isEqualTo(1);
        verify(emails).envoyer(eq(compte.getEmail()), any(), any());
    }

    @Test
    void reinitialisation_jetonInconnuOuDejaUtilise_refusee() {
        String avant = compte.getMotDePasseHash();
        assertThatThrownBy(() -> service.reinitialiser("inconnu", "NouveauMotDePasse1"))
                .isInstanceOf(RequeteInvalideException.class);
        JetonReinitialisation jeton = jeton();
        when(jetons.consommer(jeton.getId(), MAINTENANT)).thenReturn(0);
        assertThatThrownBy(() -> service.reinitialiser("jeton-recu", "NouveauMotDePasse1"))
                .isInstanceOf(RequeteInvalideException.class);

        assertThat(compte.getMotDePasseHash()).isEqualTo(avant);
        assertThat(compte.getVersionJeton()).isZero();
    }

    private JetonReinitialisation jeton() {
        JetonReinitialisation jeton = new JetonReinitialisation();
        jeton.setId(UUID.randomUUID());
        jeton.setOrganisationId(Donnees.ORGANISATION);
        jeton.setUtilisateurId(compte.getId());
        when(jetons.findByHache(ReinitialisationService.hacher("jeton-recu"))).thenReturn(Optional.of(jeton));
        return jeton;
    }
}
