package com.gestionsuivis.backend.controller;

import com.gestionsuivis.backend.security.LimiteurDemandes;
import com.gestionsuivis.backend.security.SecuriteProperties;
import com.gestionsuivis.backend.service.compte.ReinitialisationService;
import com.gestionsuivis.backend.service.compte.ServiceEmail;
import com.gestionsuivis.backend.service.plateforme.OrganisationService;
import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ComptePublicControllerTest {

    @Test
    void demandeMotDePasseOublieRenvoieUneReponseNeutreQuelleQueSoitAdresse() {
        ReinitialisationService reinitialisation = mock(ReinitialisationService.class);
        ServiceEmail emails = mock(ServiceEmail.class);
        when(emails.estSmtpActif()).thenReturn(true);
        HttpServletRequest requete = mock(HttpServletRequest.class);
        when(requete.getRemoteAddr()).thenReturn("127.0.0.1");
        ComptePublicController controller = new ComptePublicController(
                reinitialisation, mock(OrganisationService.class), emails, mock(LimiteurDemandes.class),
                new SecuriteProperties("secret de test suffisamment long".getBytes(StandardCharsets.UTF_8),
                        false, Duration.ofMinutes(60), false, List.of(), false));

        var inconnue = controller.motDePasseOublie(
                new ComptePublicController.Demande("absent@example.com"), requete);
        var existante = controller.motDePasseOublie(
                new ComptePublicController.Demande("compte@example.com"), requete);

        assertThat(inconnue.getStatusCode()).isEqualTo(HttpStatus.ACCEPTED);
        assertThat(existante.getStatusCode()).isEqualTo(HttpStatus.ACCEPTED);
        assertThat(inconnue.getBody()).isNull();
        assertThat(existante.getBody()).isNull();
        verify(reinitialisation).demanderCode("absent@example.com");
        verify(reinitialisation).demanderCode("compte@example.com");
    }
}
