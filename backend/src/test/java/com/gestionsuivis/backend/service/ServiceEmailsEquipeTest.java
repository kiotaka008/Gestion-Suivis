package com.gestionsuivis.backend.service;

import com.gestionsuivis.backend.entity.Organisation;
import com.gestionsuivis.backend.entity.Projet;
import com.gestionsuivis.backend.entity.Utilisateur;
import com.gestionsuivis.backend.repository.OrganisationRepository;
import com.gestionsuivis.backend.service.compte.ReinitialisationService;
import com.gestionsuivis.backend.service.compte.ServiceEmail;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Invitations de compte et emails d'affectation projet (responsable / membre). */
class ServiceEmailsEquipeTest {

    private final ServiceEmail emails = mock(ServiceEmail.class);
    private final ReinitialisationService invitations = mock(ReinitialisationService.class);
    private final OrganisationRepository organisations = mock(OrganisationRepository.class);
    private final ServiceEmailsEquipe service = new ServiceEmailsEquipe(emails, invitations, organisations,
            new MockEnvironment().withProperty("FRONTEND_URL", "https://app.exemple.com/"));

    @Test
    void inviter_compteActif_envoieInvitationEnArrierePlan() {
        UUID orgId = UUID.randomUUID();
        Organisation org = new Organisation();
        org.setId(orgId);
        org.setNom("Altiora");
        when(organisations.findById(orgId)).thenReturn(Optional.of(org));
        doAnswer(inv -> {
            ((Runnable) inv.getArgument(0)).run();
            return null;
        }).when(emails).enArrierePlan(any());

        Utilisateur compte = new Utilisateur();
        compte.setId(UUID.randomUUID());
        compte.setOrganisationId(orgId);
        compte.setNom("Agathe");
        compte.setEmail("agathe@exemple.com");
        compte.setActif(true);

        service.inviter(compte);

        ArgumentCaptor<Utilisateur> copie = ArgumentCaptor.forClass(Utilisateur.class);
        verify(invitations).inviter(copie.capture(), eq("Altiora"));
        assertThat(copie.getValue().getEmail()).isEqualTo("agathe@exemple.com");
        assertThat(copie.getValue()).isNotSameAs(compte);
    }

    @Test
    void inviter_compteInactif_aucunEmail() {
        Utilisateur compte = new Utilisateur();
        compte.setActif(false);
        service.inviter(compte);
        verify(invitations, never()).inviter(any(), any());
    }

    @Test
    void affecter_responsableOuMembre_envoieLienProjet() {
        Projet projet = new Projet();
        projet.setId(UUID.randomUUID());
        projet.setNom("Refonte Site");
        Utilisateur membre = new Utilisateur();
        membre.setNom("Rickael");
        membre.setEmail("rickael@exemple.com");
        membre.setActif(true);

        service.affecter(projet, membre, true);

        ArgumentCaptor<String> sujet = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<String> texte = ArgumentCaptor.forClass(String.class);
        verify(emails).envoyer(eq("rickael@exemple.com"), sujet.capture(), texte.capture());
        assertThat(sujet.getValue()).contains("responsable").contains("Refonte Site");
        assertThat(texte.getValue()).contains("https://app.exemple.com/projects/" + projet.getId());
    }

    @Test
    void affecter_dansTransaction_differeApresCommit() {
        Projet projet = new Projet();
        projet.setId(UUID.randomUUID());
        projet.setNom("API v2");
        Utilisateur membre = new Utilisateur();
        membre.setNom("Tiavina");
        membre.setEmail("tiavina@exemple.com");
        membre.setActif(true);

        TransactionSynchronizationManager.initSynchronization();
        try {
            service.affecter(projet, membre, false);
            verify(emails, never()).envoyer(any(), any(), any());
            for (TransactionSynchronization sync : TransactionSynchronizationManager.getSynchronizations()) {
                sync.afterCommit();
            }
            verify(emails).envoyer(eq("tiavina@exemple.com"), any(), any());
        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }
}
