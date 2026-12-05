package com.gestionsuivis.backend.service.compte;

import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.env.Environment;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.stereotype.Service;

import java.util.Properties;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

/**
 * Envoi d'emails par SMTP, en arrière-plan : une panne du serveur de messagerie ne bloque jamais
 * une requête et le temps de réponse ne révèle rien sur l'existence d'un compte.
 * <ul>
 *   <li>{@code MAIL_HOST}, {@code MAIL_PORT} (587), {@code MAIL_USERNAME}, {@code MAIL_PASSWORD},
 *       {@code MAIL_FROM}, {@code MAIL_STARTTLS} (true) ;</li>
 *   <li>{@code MAIL_LOG_ONLY=true} : développement uniquement, l'email (lien compris) est écrit dans
 *       le journal au lieu d'être envoyé ;</li>
 *   <li>ni l'un ni l'autre : service inactif ({@link #estActif()}).</li>
 * </ul>
 */
@Slf4j
@Service
public class ServiceEmail {

    private final JavaMailSender expediteur;
    private final String adresseExpediteur;
    private final boolean journalSeulement;
    private final ThreadPoolExecutor file = new ThreadPoolExecutor(1, 2, 60, TimeUnit.SECONDS,
            new ArrayBlockingQueue<>(500),
            (tache, executeur) -> {
                log.error("File d'attente des emails pleine : envoi refusé");
                throw new RejectedExecutionException("File d'attente des emails pleine.");
            });

    @Autowired
    public ServiceEmail(Environment environnement) {
        String hote = environnement.getProperty("MAIL_HOST", "").trim();
        String identifiant = environnement.getProperty("MAIL_USERNAME", "").trim();
        this.adresseExpediteur = environnement.getProperty("MAIL_FROM", identifiant).trim();
        this.journalSeulement = Boolean.parseBoolean(environnement.getProperty("MAIL_LOG_ONLY", "false").trim());
        // Identifiant sans mot de passe : configuration incomplète, aucun envoi ne pourrait aboutir.
        boolean incomplet = !identifiant.isEmpty() && environnement.getProperty("MAIL_PASSWORD", "").isBlank();
        this.expediteur = hote.isEmpty() || incomplet || journalSeulement ? null : creer(environnement, hote, identifiant);
        if (journalSeulement) {
            log.warn("MAIL_LOG_ONLY=true : les emails (liens compris) sont écrits dans le journal. Développement uniquement.");
        } else if (expediteur == null) {
            log.warn("MAIL_HOST ou MAIL_PASSWORD absent : aucun email ne sera envoyé (mot de passe oublié indisponible).");
        }
    }

    ServiceEmail(JavaMailSender expediteur, String adresseExpediteur) {
        this.expediteur = expediteur;
        this.adresseExpediteur = adresseExpediteur;
        this.journalSeulement = false;
    }

    private static JavaMailSender creer(Environment environnement, String hote, String identifiant) {
        JavaMailSenderImpl smtp = new JavaMailSenderImpl();
        smtp.setHost(hote);
        smtp.setPort(Integer.parseInt(environnement.getProperty("MAIL_PORT", "587").trim()));
        boolean authentifie = !identifiant.isEmpty();
        if (authentifie) {
            smtp.setUsername(identifiant);
            // Google affiche ses mots de passe d'application en 4 groupes séparés par des espaces.
            String motDePasse = environnement.getProperty("MAIL_PASSWORD", "").trim();
            smtp.setPassword(hote.endsWith("gmail.com") ? motDePasse.replace(" ", "") : motDePasse);
        }
        smtp.setDefaultEncoding("UTF-8");
        Properties p = smtp.getJavaMailProperties();
        boolean starttls = Boolean.parseBoolean(environnement.getProperty("MAIL_STARTTLS", "true").trim());
        p.put("mail.smtp.auth", String.valueOf(authentifie));
        p.put("mail.smtp.starttls.enable", String.valueOf(starttls));
        // Jamais d'envoi du mot de passe SMTP en clair si le chiffrement est demandé.
        p.put("mail.smtp.starttls.required", String.valueOf(starttls));
        p.put("mail.smtp.connectiontimeout", "10000");
        p.put("mail.smtp.timeout", "10000");
        p.put("mail.smtp.writetimeout", "10000");
        return smtp;
    }

    public boolean estActif() {
        return expediteur != null || journalSeulement;
    }

    /** Vrai uniquement si un vrai expéditeur SMTP est configuré (jamais en mode journal seul). */
    public boolean estSmtpActif() {
        return expediteur != null && !journalSeulement;
    }

    /**
     * Met en file un traitement confidentiel sans inclure son exception ni son contenu dans les journaux.
     * Renvoie faux si la file est saturée.
     */
    public boolean enArrierePlanConfidentiel(Runnable traitement) {
        try {
            file.execute(() -> {
                try {
                    traitement.run();
                } catch (RuntimeException e) {
                    log.error("Traitement confidentiel d'email en échec ({})", e.getClass().getSimpleName());
                }
            });
            return true;
        } catch (RejectedExecutionException e) {
            log.error("Traitement confidentiel d'email refusé : file d'attente saturée");
            return false;
        }
    }

    /**
     * Envoie un email de récupération sans journaliser son contenu. En cas d'échec, invalide
     * le code en appelant {@code enEchec}; le code ne sera donc jamais utilisable sans email.
     */
    public void envoyerCodeRecuperation(String destinataire, String sujet, String texte, Runnable enEchec) {
        Runnable invalider = () -> {
            try {
                enEchec.run();
            } catch (RuntimeException e) {
                log.error("Invalidation du code de récupération impossible ({})", e.getClass().getSimpleName());
            }
        };
        if (!estSmtpActif()) {
            log.error("Email de récupération non envoyé : SMTP indisponible");
            invalider.run();
            return;
        }
        try {
            file.execute(() -> {
                SimpleMailMessage message = new SimpleMailMessage();
                message.setFrom(adresseExpediteur);
                message.setTo(destinataire);
                message.setSubject(sujet);
                message.setText(texte);
                try {
                    expediteur.send(message);
                    log.info("Email de récupération transmis");
                } catch (MailException e) {
                    log.error("Email de récupération non envoyé ({})", e.getClass().getSimpleName());
                    invalider.run();
                }
            });
        } catch (RejectedExecutionException e) {
            log.error("Email de récupération non envoyé : file d'attente saturée");
            invalider.run();
        }
    }

    /** Exécute un traitement en arrière-plan (recherche de compte puis envoi). */
    public void enArrierePlan(Runnable traitement) {
        file.execute(() -> {
            try {
                traitement.run();
            } catch (RuntimeException e) {
                log.error("Traitement d'email en échec", e);
            }
        });
    }

    public void envoyer(String destinataire, String sujet, String texte) {
        enArrierePlan(() -> envoyerMaintenant(destinataire, sujet, texte));
    }

    void envoyerMaintenant(String destinataire, String sujet, String texte) {
        if (journalSeulement) {
            log.info("[MAIL_LOG_ONLY] À {} — {}\n{}", destinataire, sujet, texte);
            return;
        }
        if (expediteur == null) {
            log.warn("Email « {} » non envoyé : messagerie non configurée", sujet);
            return;
        }
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(adresseExpediteur);
        message.setTo(destinataire);
        message.setSubject(sujet);
        message.setText(texte);
        try {
            expediteur.send(message);
            log.info("Email « {} » envoyé", sujet);
        } catch (MailException e) {
            log.error("Email « {} » non envoyé ({})", sujet, e.getClass().getSimpleName(), e);
        }
    }

    @PreDestroy
    void arreter() {
        file.shutdown();
    }
}
