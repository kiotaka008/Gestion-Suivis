package com.gestionsuivis.backend.service.compte;

import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import jakarta.mail.internet.MimeMultipart;
import org.junit.jupiter.api.Test;
import org.springframework.mail.MailAuthenticationException;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mock.env.MockEnvironment;

import java.lang.reflect.Field;
import java.util.Properties;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Vérifie la construction MIME (texte + HTML), le masquage des adresses et les retries SMTP. */
class ServiceEmailTest {

    @Test
    void masquerEmail_protegeLaPartieLocale() {
        assertThat(ServiceEmail.masquerEmail("agathe@exemple.com")).isEqualTo("a***@exemple.com");
        assertThat(ServiceEmail.masquerEmail("a@exemple.com")).isEqualTo("***@exemple.com");
        assertThat(ServiceEmail.masquerEmail(null)).isEqualTo("?");
    }

    @Test
    void envoyerMaintenant_construitUnMimeMultipartAvecLienCliquable() throws Exception {
        ServiceEmail service = creerServiceAvecExpediteurFactice(out -> {
        });
        MimeMessage[] capture = new MimeMessage[1];
        JavaMailSender expediteur = recupererExpediteur(service);
        doNothing().when(expediteur).send(any(MimeMessage.class));
        when(expediteur.createMimeMessage()).thenAnswer(inv -> {
            MimeMessage msg = new MimeMessage(Session.getInstance(new Properties()));
            capture[0] = msg;
            return msg;
        });

        String lien = "https://app.exemple.com/reset-password#token=abcDEF123";
        service.envoyerMaintenant("utilisateur@outlook.com", "Réinitialisation",
                "Bonjour,\nCliquez ici :\n" + lien);

        verify(expediteur, times(1)).send(capture[0]);
        assertThat(capture[0].getFrom()[0].toString()).contains("Gestion-Suivis").contains("noreply@exemple.com");
        assertThat(capture[0].getReplyTo()[0].toString()).contains("support@exemple.com");
        assertThat(capture[0].getSubject()).isEqualTo("Réinitialisation");
        assertThat(capture[0].getContent()).isInstanceOf(MimeMultipart.class);
        MimeMultipart multipart = (MimeMultipart) capture[0].getContent();
        String texte = multipart.getBodyPart(0).getContent().toString();
        String html = multipart.getBodyPart(1).getContent().toString();
        assertThat(texte).contains(lien);
        assertThat(html).contains("<a href=\"" + lien + "\"");
    }

    @Test
    void envoyerMaintenant_reessaieSurErreurTemporairePuisReussit() throws Exception {
        ServiceEmail service = creerServiceAvecExpediteurFactice(out -> {
        });
        JavaMailSender expediteur = recupererExpediteur(service);
        when(expediteur.createMimeMessage()).thenAnswer(inv -> new MimeMessage(Session.getInstance(new Properties())));
        doThrow(new MailSendException("421 Try again later"))
                .doNothing()
                .when(expediteur).send(any(MimeMessage.class));

        service.envoyerMaintenant("user@gmail.com", "Test", "Corps du message");

        verify(expediteur, times(2)).send(any(MimeMessage.class));
    }

    @Test
    void envoyerMaintenant_neReessaiePasSurErreurAuthentification() throws Exception {
        ServiceEmail service = creerServiceAvecExpediteurFactice(out -> {
        });
        JavaMailSender expediteur = recupererExpediteur(service);
        when(expediteur.createMimeMessage()).thenAnswer(inv -> new MimeMessage(Session.getInstance(new Properties())));
        doThrow(new MailAuthenticationException("535 Bad credentials"))
                .when(expediteur).send(any(MimeMessage.class));

        service.envoyerMaintenant("user@gmail.com", "Test", "Corps du message");

        verify(expediteur, times(1)).send(any(MimeMessage.class));
    }

    private ServiceEmail creerServiceAvecExpediteurFactice(java.util.function.Consumer<JavaMailSender> config)
            throws Exception {
        MockEnvironment env = new MockEnvironment()
                .withProperty("MAIL_HOST", "smtp.exemple.com")
                .withProperty("MAIL_PORT", "587")
                .withProperty("MAIL_USERNAME", "noreply@exemple.com")
                .withProperty("MAIL_PASSWORD", "secret")
                .withProperty("MAIL_FROM", "noreply@exemple.com")
                .withProperty("MAIL_FROM_NAME", "Gestion-Suivis")
                .withProperty("MAIL_REPLY_TO", "support@exemple.com");
        ServiceEmail service = new ServiceEmail(env);
        JavaMailSender mockSender = mock(JavaMailSender.class);
        config.accept(mockSender);
        Field champ = ServiceEmail.class.getDeclaredField("expediteur");
        champ.setAccessible(true);
        champ.set(service, mockSender);
        return service;
    }

    private JavaMailSender recupererExpediteur(ServiceEmail service) throws Exception {
        Field champ = ServiceEmail.class.getDeclaredField("expediteur");
        champ.setAccessible(true);
        return (JavaMailSender) champ.get(service);
    }
}
