package com.gestionsuivis.backend.service;

import com.gestionsuivis.backend.entity.Organisation;
import com.gestionsuivis.backend.entity.Role;
import com.gestionsuivis.backend.repository.OrganisationRepository;
import com.gestionsuivis.backend.service.compte.ReinitialisationService;
import com.gestionsuivis.backend.service.compte.ServiceEmail;
import com.gestionsuivis.backend.support.Donnees;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import java.util.Optional;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class ServiceEmailsEquipeTest {
    private final ServiceEmail emails = mock(ServiceEmail.class);
    private final ReinitialisationService invitations = mock(ReinitialisationService.class);
    private final OrganisationRepository organisations = mock(OrganisationRepository.class);
    private final ServiceEmailsEquipe service = new ServiceEmailsEquipe(emails, invitations, organisations,
            new MockEnvironment().withProperty("FRONTEND_URL", "https://app.exemple.com/"));

    @AfterEach
    void nettoyer() {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    void membre_emailAvecProjetRoleEtLien_sansDependreDesPreferencesNotification() {
        var membre = Donnees.utilisateur("Membre", Role.EMPLOYE);
        var projet = Donnees.projet("Budget", Donnees.utilisateur("Chef", Role.MANAGER));
        service.affecter(projet, membre, false);
        verify(emails).envoyer(eq(membre.getEmail()), contains("membre"),
                argThat(t -> t.contains("Budget") && t.contains("comme membre")
                        && t.contains("https://app.exemple.com/projects/" + projet.getId())));
    }

    @Test
    void responsable_emailAvecRoleResponsable() {
        var chef = Donnees.utilisateur("Chef", Role.MANAGER);
        service.affecter(Donnees.projet("Budget", chef), chef, true);
        verify(emails).envoyer(eq(chef.getEmail()), contains("responsable"), contains("comme responsable"));
    }

    @Test
    void validation_envoiDiffereAvecValeursDeLAffectation() {
        TransactionSynchronizationManager.initSynchronization();
        var membre = Donnees.utilisateur("Membre", Role.EMPLOYE);
        var projet = Donnees.projet("Budget", membre);
        service.affecter(projet, membre, false);
        verifyNoInteractions(emails);
        membre.setEmail("autre@exemple.com");
        projet.setNom("Autre");
        TransactionSynchronizationManager.getSynchronizations().forEach(TransactionSynchronization::afterCommit);
        verify(emails).envoyer(eq("membre@exemple.com"), contains("Budget"), contains("Budget"));
    }

    @Test
    void annulation_aucunEmail() {
        TransactionSynchronizationManager.initSynchronization();
        var membre = Donnees.utilisateur("Membre", Role.EMPLOYE);
        service.affecter(Donnees.projet("Budget", membre), membre, false);
        TransactionSynchronizationManager.getSynchronizations()
                .forEach(s -> s.afterCompletion(TransactionSynchronization.STATUS_ROLLED_BACK));
        verifyNoInteractions(emails);
    }

    @Test
    void invitation_apresValidationPourCompteMembre() {
        TransactionSynchronizationManager.initSynchronization();
        var compte = Donnees.utilisateur("Membre", Role.EMPLOYE);
        Organisation organisation = new Organisation();
        organisation.setNom("Entreprise");
        when(organisations.findById(compte.getOrganisationId())).thenReturn(Optional.of(organisation));
        service.inviter(compte);
        verifyNoInteractions(emails, invitations);
        TransactionSynchronizationManager.getSynchronizations().forEach(TransactionSynchronization::afterCommit);
        ArgumentCaptor<Runnable> tache = ArgumentCaptor.forClass(Runnable.class);
        verify(emails).enArrierePlan(tache.capture());
        tache.getValue().run();
        verify(invitations).inviter(argThat(u -> u.getId().equals(compte.getId())
                && u.getOrganisationId().equals(compte.getOrganisationId())
                && u.getEmail().equals(compte.getEmail())), eq("Entreprise"));
    }

    @Test
    void compteInactif_aucunEmailNiInvitation() {
        var compte = Donnees.utilisateur("Membre", Role.EMPLOYE);
        compte.setActif(false);
        service.inviter(compte);
        service.affecter(Donnees.projet("Budget", compte), compte, false);
        verifyNoInteractions(emails, invitations, organisations);
    }

    @Test
    void invitationTransactionAnnulee_aucunLienPrepare() {
        TransactionSynchronizationManager.initSynchronization();
        service.inviter(Donnees.utilisateur("Membre", Role.EMPLOYE));
        TransactionSynchronizationManager.getSynchronizations()
                .forEach(s -> s.afterCompletion(TransactionSynchronization.STATUS_ROLLED_BACK));
        verifyNoInteractions(emails, invitations);
    }
}
