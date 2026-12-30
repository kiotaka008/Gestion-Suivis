package com.gestionsuivis.backend.service.ia;

import com.gestionsuivis.backend.config.ExecuteurOrganisation;
import com.gestionsuivis.backend.dto.ia.AnalyseRisquesIaReponse;
import com.gestionsuivis.backend.entity.Activite;
import com.gestionsuivis.backend.entity.Organisation;
import com.gestionsuivis.backend.entity.Priorite;
import com.gestionsuivis.backend.entity.Projet;
import com.gestionsuivis.backend.entity.Role;
import com.gestionsuivis.backend.entity.StatutActivite;
import com.gestionsuivis.backend.entity.StatutProjet;
import com.gestionsuivis.backend.entity.TypeNotification;
import com.gestionsuivis.backend.entity.Utilisateur;
import com.gestionsuivis.backend.repository.ActiviteRepository;
import com.gestionsuivis.backend.repository.NotificationRepository;
import com.gestionsuivis.backend.repository.OrganisationRepository;
import com.gestionsuivis.backend.repository.ProjetRepository;
import com.gestionsuivis.backend.security.ControleAcces;
import com.gestionsuivis.backend.security.UtilisateurCourant;
import com.gestionsuivis.backend.service.NotificationService;
import com.gestionsuivis.backend.service.compte.ServiceEmail;
import com.gestionsuivis.backend.support.Donnees;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.transaction.PlatformTransactionManager;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Informateur IA : détection de retard, recommandation IA / repli local, notification + email. */
class InformateurIaServiceTest {

    private static final Instant MAINTENANT = Instant.parse("2026-12-27T07:30:00Z");

    private final OrganisationRepository organisations = mock(OrganisationRepository.class);
    private final ProjetRepository projets = mock(ProjetRepository.class);
    private final ActiviteRepository activites = mock(ActiviteRepository.class);
    private final NotificationRepository notifRepo = mock(NotificationRepository.class);
    private final NotificationService notifications = mock(NotificationService.class);
    private final ServiceEmail emails = mock(ServiceEmail.class);
    private final ServiceIaClient clientIa = mock(ServiceIaClient.class);
    private final InformateurIaService service = new InformateurIaService(
            organisations, projets, activites, notifRepo, notifications, emails, clientIa,
            new ExecuteurOrganisation(mock(PlatformTransactionManager.class)),
            mock(ControleAcces.class), mock(UtilisateurCourant.class),
            Clock.fixed(MAINTENANT, ZoneOffset.UTC),
            new MockEnvironment().withProperty("FRONTEND_URL", "https://app.exemple.com"));

    @Test
    void projetEnRetard_envoieAlerteIaEtEmailAvecRecommandationIa() {
        Utilisateur chef = Donnees.utilisateur("Chef", Role.MANAGER);
        Projet projet = projetEnRetard(chef);
        Activite a = new Activite();
        a.setTitre("Livrer API");
        a.setStatut(StatutActivite.EN_COURS);
        a.setPriorite(Priorite.HAUTE);
        a.setDateEcheance(LocalDate.of(2026, 12, 20));
        when(projets.findAll()).thenReturn(List.of(projet));
        when(activites.findByProjetId(projet.getId())).thenReturn(List.of(a));
        when(clientIa.analyserRisques(any(), eq(chef.getId().toString())))
                .thenReturn(new AnalyseRisquesIaReponse("high", List.of(), "Réaffecter la tâche critique.", null, "groq"));

        var bilan = service.analyserOrganisation(Donnees.ORGANISATION);

        assertThat(bilan.projetsAnalyses()).isEqualTo(1);
        assertThat(bilan.alertesEnvoyees()).isEqualTo(1);
        verify(notifications).notifier(any(), eq(null), eq(TypeNotification.IA),
                eq("Alerte IA : projet « Migration » en retard"), any());
        ArgumentCaptor<String> corps = ArgumentCaptor.forClass(String.class);
        verify(emails).envoyer(eq(chef.getEmail()), eq("Alerte IA : projet « Migration » en retard"), corps.capture());
        assertThat(corps.getValue()).contains("Réaffecter la tâche critique.");
        assertThat(corps.getValue()).contains("https://app.exemple.com/projects/" + projet.getId());
    }

    @Test
    void serviceIaIndisponible_utiliseRecommandationLocaleSansEchouer() {
        Utilisateur chef = Donnees.utilisateur("Chef", Role.MANAGER);
        Projet projet = projetEnRetard(chef);
        when(projets.findAll()).thenReturn(List.of(projet));
        when(activites.findByProjetId(projet.getId())).thenReturn(List.of());
        when(clientIa.analyserRisques(any(), any())).thenThrow(new RuntimeException("IA hors ligne"));

        var bilan = service.analyserOrganisation(Donnees.ORGANISATION);

        assertThat(bilan.alertesEnvoyees()).isEqualTo(1);
        ArgumentCaptor<String> corps = ArgumentCaptor.forClass(String.class);
        verify(emails).envoyer(eq(chef.getEmail()), any(), corps.capture());
        assertThat(corps.getValue()).contains("replanifiez l'échéance");
    }

    @Test
    void projetDejaNotifie_aucunDoublon() {
        Utilisateur chef = Donnees.utilisateur("Chef", Role.MANAGER);
        Projet projet = projetEnRetard(chef);
        when(projets.findAll()).thenReturn(List.of(projet));
        when(activites.findByProjetId(projet.getId())).thenReturn(List.of());
        when(notifRepo.existsByDestinataireIdAndTypeAndMessageAndDateCreationAfter(any(), eq(TypeNotification.IA), any(), any()))
                .thenReturn(true);

        var bilan = service.analyserOrganisation(Donnees.ORGANISATION);

        assertThat(bilan.projetsAnalyses()).isEqualTo(1);
        assertThat(bilan.alertesEnvoyees()).isZero();
        verify(emails, never()).envoyer(any(), any(), any());
    }

    private Projet projetEnRetard(Utilisateur chef) {
        Projet projet = new Projet();
        projet.setId(UUID.randomUUID());
        projet.setNom("Migration");
        projet.setStatut(StatutProjet.EN_COURS);
        projet.setDateEcheance(LocalDate.of(2026, 12, 24));
        projet.setAvancement(40);
        projet.setChefDeProjet(chef);
        return projet;
    }
}
