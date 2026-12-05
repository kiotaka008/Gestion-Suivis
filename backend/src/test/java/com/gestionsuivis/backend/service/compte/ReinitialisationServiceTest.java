package com.gestionsuivis.backend.service.compte;

import com.gestionsuivis.backend.config.ExecuteurOrganisation;
import com.gestionsuivis.backend.dto.auth.CompleterReinitialisationRequest;
import com.gestionsuivis.backend.entity.CodeReinitialisation;
import com.gestionsuivis.backend.entity.JetonReinitialisation;
import com.gestionsuivis.backend.entity.Organisation;
import com.gestionsuivis.backend.entity.Role;
import com.gestionsuivis.backend.entity.StatutOrganisation;
import com.gestionsuivis.backend.entity.Utilisateur;
import com.gestionsuivis.backend.repository.CodeReinitialisationRepository;
import com.gestionsuivis.backend.exception.RequeteInvalideException;
import com.gestionsuivis.backend.repository.JetonReinitialisationRepository;
import com.gestionsuivis.backend.repository.OrganisationRepository;
import com.gestionsuivis.backend.repository.UtilisateurRepository;
import com.gestionsuivis.backend.service.AuditService;
import com.gestionsuivis.backend.support.Donnees;
import com.gestionsuivis.backend.security.SecuriteProperties;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.mockito.ArgumentCaptor;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.AnnotationTransactionAttributeSource;
import jakarta.validation.Validation;
import jakarta.validation.Validator;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Mot de passe oublié : jeton haché, usage unique, sessions fermées, aucune fuite d'existence. */
class ReinitialisationServiceTest {

    private static final Instant MAINTENANT = Instant.parse("2026-11-30T10:00:00Z");

    private final JetonReinitialisationRepository jetons = mock(JetonReinitialisationRepository.class);
    private final CodeReinitialisationRepository codes = mock(CodeReinitialisationRepository.class);
    private final UtilisateurRepository utilisateurs = mock(UtilisateurRepository.class);
    private final OrganisationRepository organisations = mock(OrganisationRepository.class);
    private final ServiceEmail emails = mock(ServiceEmail.class);
    private final BCryptPasswordEncoder encodeur = new BCryptPasswordEncoder(4);
    private final ReinitialisationService service = new ReinitialisationService(jetons, codes, utilisateurs,
            organisations, new ExecuteurOrganisation(mock(PlatformTransactionManager.class)), encodeur, emails,
            mock(AuditService.class), Clock.fixed(MAINTENANT, ZoneOffset.UTC),
            new MockEnvironment().withProperty("FRONTEND_URL", "https://app.exemple.com/"),
            new SecuriteProperties("secret de test suffisamment long pour HMAC".getBytes(),
                    false, java.time.Duration.ofMinutes(60), false, List.of(), false));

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
    void demandeCode_enregistreSeulementUnHmacEtExpireApresQuinzeMinutes() {
        when(codes.findByEmailHacheAndCodeHacheIsNotNullAndUtiliseLeIsNullAndInvalideLeIsNullAndExpirationAfterAndTentativesLessThanOrderByDateCreationDesc(
                anyString(), eq(MAINTENANT), eq(5))).thenReturn(List.of());
        when(codes.saveAndFlush(any())).thenAnswer(invocation -> {
            CodeReinitialisation defi = invocation.getArgument(0);
            defi.setId(UUID.randomUUID());
            return defi;
        });

        service.traiterDemandeCode(compte.getEmail());

        ArgumentCaptor<CodeReinitialisation> enregistre = ArgumentCaptor.forClass(CodeReinitialisation.class);
        ArgumentCaptor<String> texte = ArgumentCaptor.forClass(String.class);
        verify(codes).invaliderUtilisateur(compte.getId(), MAINTENANT);
        verify(codes).saveAndFlush(enregistre.capture());
        verify(emails).envoyerCodeRecuperation(eq(compte.getEmail()), any(), texte.capture(), any(Runnable.class));
        String code = extraireCode(texte.getValue());
        assertThat(code).matches("\\d{6}");
        assertThat(enregistre.getValue().getCodeHache()).hasSize(64).isNotEqualTo(code);
        assertThat(enregistre.getValue().getExpiration()).isEqualTo(MAINTENANT.plusSeconds(900));
        assertThat(texte.getValue()).contains("ALTIORA-PREST", "15 minutes", "ignorez cet email");
    }

    @Test
    void demandeCode_adresseInconnueOuOrganisationSuspendue_neCreeAucunCode() {
        service.traiterDemandeCode("inconnu@exemple.com");
        organisation.setStatut(StatutOrganisation.SUSPENDUE);
        service.traiterDemandeCode(compte.getEmail());

        verify(codes, never()).saveAndFlush(any());
        verify(emails, never()).envoyerCodeRecuperation(any(), any(), any(), any());
    }

    @ParameterizedTest
    @EnumSource(Role.class)
    void demandeCode_estDisponiblePourTousLesRoles(Role role) {
        compte.setRole(role);
        when(codes.findByEmailHacheAndCodeHacheIsNotNullAndUtiliseLeIsNullAndInvalideLeIsNullAndExpirationAfterAndTentativesLessThanOrderByDateCreationDesc(
                anyString(), eq(MAINTENANT), eq(5))).thenReturn(List.of());
        when(codes.saveAndFlush(any())).thenAnswer(invocation -> {
            CodeReinitialisation defi = invocation.getArgument(0);
            defi.setId(UUID.randomUUID());
            return defi;
        });

        service.traiterDemandeCode(compte.getEmail());

        verify(emails).envoyerCodeRecuperation(eq(compte.getEmail()), any(), any(), any(Runnable.class));
    }

    @Test
    void verificationCode_correctDonneUnePreuveDistincteEtConsommeLeCode() {
        CodeEtDefi demande = demanderCode();
        when(codes.findByEmailHacheAndCodeHacheIsNotNullAndUtiliseLeIsNullAndInvalideLeIsNullAndExpirationAfterAndTentativesLessThanOrderByDateCreationDesc(
                demande.defi().getEmailHache(), MAINTENANT, 5)).thenReturn(List.of(demande.defi()));
        when(organisations.findById(compte.getOrganisationId())).thenReturn(Optional.of(organisation));
        when(codes.verifierCode(eq(demande.defi().getId()), eq(MAINTENANT), anyString())).thenReturn(1);

        String preuve = service.verifierCode(compte.getEmail(), demande.code());

        assertThat(preuve).hasSize(43).isNotEqualTo(demande.code());
        verify(codes).verifierCode(eq(demande.defi().getId()), eq(MAINTENANT), anyString());

        when(codes.findByEmailHacheAndCodeHacheIsNotNullAndUtiliseLeIsNullAndInvalideLeIsNullAndExpirationAfterAndTentativesLessThanOrderByDateCreationDesc(
                demande.defi().getEmailHache(), MAINTENANT, 5)).thenReturn(List.of());
        assertThatThrownBy(() -> service.verifierCode(compte.getEmail(), demande.code()))
                .isInstanceOf(RequeteInvalideException.class);
    }

    @Test
    void verificationCode_defiExpireOuDejaUtilise_refuseSansAugmenterLesTentatives() {
        CodeEtDefi demande = demanderCode();
        when(codes.findByEmailHacheAndCodeHacheIsNotNullAndUtiliseLeIsNullAndInvalideLeIsNullAndExpirationAfterAndTentativesLessThanOrderByDateCreationDesc(
                demande.defi().getEmailHache(), MAINTENANT, 5)).thenReturn(List.of());

        assertThatThrownBy(() -> service.verifierCode(compte.getEmail(), demande.code()))
                .isInstanceOf(RequeteInvalideException.class);

        verify(codes, never()).incrementerTentatives(any(), any());
    }

    @Test
    void verificationCode_incorrectOuExpireEstRefuseeEtUneTentativeEstComptee() {
        CodeEtDefi demande = demanderCode();
        when(codes.findByEmailHacheAndCodeHacheIsNotNullAndUtiliseLeIsNullAndInvalideLeIsNullAndExpirationAfterAndTentativesLessThanOrderByDateCreationDesc(
                demande.defi().getEmailHache(), MAINTENANT, 5)).thenReturn(List.of(demande.defi()));

        assertThatThrownBy(() -> service.verifierCode(compte.getEmail(), mauvaisCode(demande.code())))
                .isInstanceOf(RequeteInvalideException.class).hasMessage(ReinitialisationService.CODE_INVALIDE);

        verify(codes).incrementerTentatives(demande.defi().getId(), MAINTENANT);
        when(codes.findByEmailHacheAndCodeHacheIsNotNullAndUtiliseLeIsNullAndInvalideLeIsNullAndExpirationAfterAndTentativesLessThanOrderByDateCreationDesc(
                demande.defi().getEmailHache(), MAINTENANT, 5)).thenReturn(List.of());
        assertThatThrownBy(() -> service.verifierCode(compte.getEmail(), demande.code()))
                .isInstanceOf(RequeteInvalideException.class);
    }

    @Test
    void verificationCode_bloqueApresCinqTentativesIncorrectes() {
        CodeEtDefi demande = demanderCode();
        when(codes.findByEmailHacheAndCodeHacheIsNotNullAndUtiliseLeIsNullAndInvalideLeIsNullAndExpirationAfterAndTentativesLessThanOrderByDateCreationDesc(
                demande.defi().getEmailHache(), MAINTENANT, 5))
                .thenAnswer(invocation -> demande.defi().getTentatives() < 5 ? List.of(demande.defi()) : List.of());
        when(codes.incrementerTentatives(eq(demande.defi().getId()), eq(MAINTENANT))).thenAnswer(invocation -> {
            demande.defi().setTentatives(demande.defi().getTentatives() + 1);
            return 1;
        });

        for (int i = 0; i < 5; i++) {
            assertThatThrownBy(() -> service.verifierCode(compte.getEmail(), mauvaisCode(demande.code())))
                    .isInstanceOf(RequeteInvalideException.class);
        }
        assertThat(demande.defi().getTentatives()).isEqualTo(5);
        assertThatThrownBy(() -> service.verifierCode(compte.getEmail(), demande.code()))
                .isInstanceOf(RequeteInvalideException.class);
        verify(codes, org.mockito.Mockito.times(5)).incrementerTentatives(demande.defi().getId(), MAINTENANT);
    }

    @Test
    void incrementDesTentativesEstCommitteDansUneNouvelleTransaction() throws NoSuchMethodException {
        var source = new AnnotationTransactionAttributeSource();
        var attribut = source.getTransactionAttribute(
                CodeReinitialisationRepository.class.getMethod("incrementerTentatives", UUID.class, Instant.class),
                CodeReinitialisationRepository.class);

        assertThat(attribut).isNotNull();
        assertThat(attribut.getPropagationBehavior())
                .isEqualTo(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    @Test
    void changementParCode_encodeLeNouveauMotDePasseEtRevoqueLesSessions() {
        compte.setMotDePasseHash(encodeur.encode("AncienMotDePasse1"));
        String preuve = "preuve-valide";
        CodeReinitialisation defi = new CodeReinitialisation();
        defi.setId(UUID.randomUUID());
        defi.setOrganisationId(compte.getOrganisationId());
        defi.setUtilisateurId(compte.getId());
        defi.setExpiration(MAINTENANT.plusSeconds(900));
        when(codes.findByJetonReinitialisationHacheAndTermineLeIsNullAndExpirationAfter(
                ReinitialisationService.hacher(preuve), MAINTENANT)).thenReturn(Optional.of(defi));
        when(codes.consommerJeton(defi.getId(), ReinitialisationService.hacher(preuve), MAINTENANT)).thenReturn(1);
        String ancienHash = compte.getMotDePasseHash();
        Role roleInitial = compte.getRole();
        UUID organisationInitiale = compte.getOrganisationId();

        service.completerReinitialisation(preuve, "NouveauMotDePasse1");

        assertThat(compte.getMotDePasseHash()).isNotEqualTo(ancienHash);
        assertThat(encodeur.matches("NouveauMotDePasse1", compte.getMotDePasseHash())).isTrue();
        assertThat(encodeur.matches("AncienMotDePasse1", compte.getMotDePasseHash())).isFalse();
        assertThat(compte.getVersionJeton()).isEqualTo(1);
        assertThat(compte.getRole()).isEqualTo(roleInitial);
        assertThat(compte.getOrganisationId()).isEqualTo(organisationInitiale);
        verify(codes).invaliderUtilisateur(compte.getId(), MAINTENANT);

        when(codes.findByJetonReinitialisationHacheAndTermineLeIsNullAndExpirationAfter(
                ReinitialisationService.hacher(preuve), MAINTENANT)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.completerReinitialisation(preuve, "AutreNouveauMotDePasse1"))
                .isInstanceOf(RequeteInvalideException.class);
        assertThat(encodeur.matches("NouveauMotDePasse1", compte.getMotDePasseHash())).isTrue();
    }

    @Test
    void changementParCode_refuseUneOrganisationSuspendue() {
        String preuve = "preuve-valide";
        CodeReinitialisation defi = new CodeReinitialisation();
        defi.setId(UUID.randomUUID());
        defi.setOrganisationId(compte.getOrganisationId());
        defi.setUtilisateurId(compte.getId());
        defi.setExpiration(MAINTENANT.plusSeconds(900));
        when(codes.findByJetonReinitialisationHacheAndTermineLeIsNullAndExpirationAfter(
                ReinitialisationService.hacher(preuve), MAINTENANT)).thenReturn(Optional.of(defi));
        when(organisations.existsByIdAndStatut(compte.getOrganisationId(), StatutOrganisation.SUSPENDUE))
                .thenReturn(true);
        String ancienHash = compte.getMotDePasseHash();

        assertThatThrownBy(() -> service.completerReinitialisation(preuve, "NouveauMotDePasse1"))
                .isInstanceOf(RequeteInvalideException.class);

        assertThat(compte.getMotDePasseHash()).isEqualTo(ancienHash);
        verify(codes, never()).consommerJeton(any(), anyString(), any());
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

    @Test
    void nouveauMotDePasse_estValideSelonLesReglesBcrypt() {
        try (var usine = Validation.buildDefaultValidatorFactory()) {
            Validator validateur = usine.getValidator();
            assertThat(validateur.validate(new CompleterReinitialisationRequest(
                    "preuve-valide", "court"))).anyMatch(erreur -> erreur.getPropertyPath().toString().equals("newPassword"));
            assertThat(validateur.validate(new CompleterReinitialisationRequest(
                    "preuve-valide", "MotDePasseValide1"))).isEmpty();
            assertThat(validateur.validate(new CompleterReinitialisationRequest(
                    "preuve-valide", "é".repeat(37)))).anyMatch(erreur -> erreur.getPropertyPath().toString().equals("newPassword"));
        }
    }

    private JetonReinitialisation jeton() {
        JetonReinitialisation jeton = new JetonReinitialisation();
        jeton.setId(UUID.randomUUID());
        jeton.setOrganisationId(Donnees.ORGANISATION);
        jeton.setUtilisateurId(compte.getId());
        when(jetons.findByHache(ReinitialisationService.hacher("jeton-recu"))).thenReturn(Optional.of(jeton));
        return jeton;
    }

    private CodeEtDefi demanderCode() {
        when(codes.findByEmailHacheAndCodeHacheIsNotNullAndUtiliseLeIsNullAndInvalideLeIsNullAndExpirationAfterAndTentativesLessThanOrderByDateCreationDesc(
                anyString(), eq(MAINTENANT), eq(5))).thenReturn(List.of());
        when(codes.saveAndFlush(any())).thenAnswer(invocation -> {
            CodeReinitialisation defi = invocation.getArgument(0);
            defi.setId(UUID.randomUUID());
            return defi;
        });
        service.traiterDemandeCode(compte.getEmail());
        ArgumentCaptor<CodeReinitialisation> defi = ArgumentCaptor.forClass(CodeReinitialisation.class);
        ArgumentCaptor<String> texte = ArgumentCaptor.forClass(String.class);
        verify(codes).saveAndFlush(defi.capture());
        verify(emails).envoyerCodeRecuperation(eq(compte.getEmail()), any(), texte.capture(), any(Runnable.class));
        return new CodeEtDefi(defi.getValue(), extraireCode(texte.getValue()));
    }

    private static String extraireCode(String texte) {
        return texte.replaceAll("(?s).*\\n\\n(\\d{6})\\n\\nCe code.*", "$1");
    }

    private static String mauvaisCode(String code) {
        return code.equals("000000") ? "999999" : "000000";
    }

    private record CodeEtDefi(CodeReinitialisation defi, String code) {
    }
}
