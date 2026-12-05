package com.gestionsuivis.backend.service.compte;

import com.icegreen.greenmail.util.GreenMail;
import com.icegreen.greenmail.util.ServerSetup;
import org.junit.jupiter.api.Test;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;

import jakarta.mail.internet.MimeMessage;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;

class ServiceEmailTest {

    @Test
    void envoieUnEmailParSmtpEtLeMessageEstRecu() throws Exception {
        ServerSetup setup = new ServerSetup(0, "127.0.0.1", ServerSetup.PROTOCOL_SMTP)
                .dynamicPort();
        setup.setServerStartupTimeout(15_000);
        GreenMail serveurSmtp = new GreenMail(setup);
        serveurSmtp.start();

        JavaMailSenderImpl expediteur = new JavaMailSenderImpl();
        expediteur.setHost("127.0.0.1");
        expediteur.setPort(serveurSmtp.getSmtp().getPort());
        expediteur.getJavaMailProperties().put("mail.smtp.auth", "false");
        expediteur.getJavaMailProperties().put("mail.smtp.starttls.enable", "false");
        expediteur.getJavaMailProperties().put("mail.smtp.connectiontimeout", "2000");
        expediteur.getJavaMailProperties().put("mail.smtp.timeout", "2000");
        expediteur.getJavaMailProperties().put("mail.smtp.writetimeout", "2000");

        ServiceEmail service = new ServiceEmail(expediteur, "no-reply@example.com");
        try {
            service.envoyerCodeRecuperation("user@example.com", "Code de vérification",
                    "Votre code est 123456.", () -> {
                        throw new AssertionError("Le code ne doit pas être invalidé si le SMTP accepte l'email.");
                    });

            assertThat(serveurSmtp.waitForIncomingEmail(5_000, 1)).isTrue();
            MimeMessage recu = serveurSmtp.getReceivedMessages()[0];
            assertThat(recu.getAllRecipients()).extracting(Object::toString).containsExactly("user@example.com");
            assertThat(recu.getFrom()).extracting(Object::toString).containsExactly("no-reply@example.com");
            assertThat(recu.getSubject()).isEqualTo("Code de vérification");
            assertThat(recu.getContent().toString()).contains("123456");
        } finally {
            service.arreter();
            serveurSmtp.stop();
        }
    }

    @Test
    void echecSmtpInvalideLeCode() throws InterruptedException {
        JavaMailSender expediteur = mock(JavaMailSender.class);
        doThrow(new MailSendException("SMTP indisponible")).when(expediteur).send(any(SimpleMailMessage.class));
        ServiceEmail service = new ServiceEmail(expediteur, "no-reply@example.com");
        CountDownLatch invalidation = new CountDownLatch(1);

        try {
            service.envoyerCodeRecuperation("user@example.com", "Recovery code",
                    "secret 123456", invalidation::countDown);

            assertThat(invalidation.await(5, TimeUnit.SECONDS)).isTrue();
        } finally {
            service.arreter();
        }
    }
}
