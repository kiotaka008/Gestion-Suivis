package com.gestionsuivis.backend.service.compte;

import jakarta.annotation.PreDestroy;
import jakarta.mail.Message;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeBodyPart;
import jakarta.mail.internet.MimeMessage;
import jakarta.mail.internet.MimeMultipart;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.env.Environment;
import org.springframework.mail.MailAuthenticationException;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.stereotype.Service;

import java.io.UnsupportedEncodingException;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Properties;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

/**
 * Envoi d'emails par SMTP, en arrière-plan : une panne du serveur de messagerie ne bloque jamais
 * une requête et le temps de réponse ne révèle rien sur l'existence d'un compte.
 * <ul>
 *   <li>{@code MAIL_HOST}, {@code MAIL_PORT} (587), {@code MAIL_USERNAME}, {@code MAIL_PASSWORD},
 *       {@code MAIL_FROM}, {@code MAIL_FROM_NAME}, {@code MAIL_REPLY_TO},
 *       {@code MAIL_STARTTLS} (true), {@code MAIL_SSL} (false), {@code MAIL_DEBUG} (false) ;</li>
 *   <li>{@code MAIL_LOG_ONLY=true} : développement uniquement, l'email (lien compris) est écrit dans
 *       le journal au lieu d'être envoyé ;</li>
 *   <li>ni l'un ni l'autre : service inactif ({@link #estActif()}).</li>
 * </ul>
 */
@Slf4j
@Service
public class ServiceEmail {

    private static final int TENTATIVES_MAX = 3;
    private static final long[] ATTENTES_MS = {0L, 2000L, 5000L};

    private final JavaMailSender expediteur;
    private final String adresseExpediteur;
    private final String nomExpediteur;
    private final String adresseReponse;
    private final boolean journalSeulement;
    private final ThreadPoolExecutor file = new ThreadPoolExecutor(1, 2, 60, TimeUnit.SECONDS,
            new ArrayBlockingQueue<>(500),
            (tache, executeur) -> log.error("File d'attente des emails pleine : envoi abandonné"));

    public ServiceEmail(Environment environnement) {
        String hote = environnement.getProperty("MAIL_HOST", "").trim();
        String identifiant = environnement.getProperty("MAIL_USERNAME", "").trim();
        this.adresseExpediteur = environnement.getProperty("MAIL_FROM", identifiant).trim();
        this.nomExpediteur = environnement.getProperty("MAIL_FROM_NAME", "Gestion-Suivis").trim();
        this.adresseReponse = environnement.getProperty("MAIL_REPLY_TO", "").trim();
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

    private static JavaMailSender creer(Environment environnement, String hote, String identifiant) {
        JavaMailSenderImpl smtp = new JavaMailSenderImpl();
        int port = Integer.parseInt(environnement.getProperty("MAIL_PORT", "587").trim());
        smtp.setHost(hote);
        smtp.setPort(port);
        boolean authentifie = !identifiant.isEmpty();
        if (authentifie) {
            smtp.setUsername(identifiant);
            // Google affiche ses mots de passe d'application en 4 groupes séparés par des espaces.
            String motDePasse = environnement.getProperty("MAIL_PASSWORD", "").trim();
            smtp.setPassword(hote.endsWith("gmail.com") ? motDePasse.replace(" ", "") : motDePasse);
        }
        smtp.setDefaultEncoding("UTF-8");
        Properties p = smtp.getJavaMailProperties();
        boolean ssl = Boolean.parseBoolean(environnement.getProperty("MAIL_SSL", String.valueOf(port == 465)).trim());
        boolean starttls = !ssl && Boolean.parseBoolean(environnement.getProperty("MAIL_STARTTLS", "true").trim());
        boolean debug = Boolean.parseBoolean(environnement.getProperty("MAIL_DEBUG", "false").trim());
        p.put("mail.smtp.auth", String.valueOf(authentifie));
        p.put("mail.smtp.ssl.enable", String.valueOf(ssl));
        p.put("mail.smtp.starttls.enable", String.valueOf(starttls));
        // Jamais d'envoi du mot de passe SMTP en clair si le chiffrement est demandé.
        p.put("mail.smtp.starttls.required", String.valueOf(starttls));
        p.put("mail.smtp.connectiontimeout", "10000");
        p.put("mail.smtp.timeout", "10000");
        p.put("mail.smtp.writetimeout", "10000");
        if (debug) {
            p.put("mail.debug", "true");
        }
        return smtp;
    }

    public boolean estActif() {
        return expediteur != null || journalSeulement;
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
        String cibleMasquee = masquerEmail(destinataire);
        for (int tentative = 1; tentative <= TENTATIVES_MAX; tentative++) {
            try {
                if (ATTENTES_MS[tentative - 1] > 0) {
                    Thread.sleep(ATTENTES_MS[tentative - 1]);
                }
                MimeMessage message = construireMessage(destinataire, sujet, texte);
                expediteur.send(message);
                log.info("Email « {} » accepté par le serveur SMTP pour {} (tentative {}/{})",
                        sujet, cibleMasquee, tentative, TENTATIVES_MAX);
                return;
            } catch (MailAuthenticationException e) {
                log.error("Email « {} » refusé pour {} : échec d'authentification SMTP ({})",
                        sujet, cibleMasquee, e.getMessage(), e);
                return;
            } catch (MailException e) {
                if (tentative == TENTATIVES_MAX) {
                    log.error("Email « {} » non envoyé à {} après {} tentatives ({}: {})",
                            sujet, cibleMasquee, TENTATIVES_MAX, e.getClass().getSimpleName(), e.getMessage(), e);
                } else {
                    log.warn("Échec temporaire d'envoi « {} » vers {} (tentative {}/{}), nouvelle tentative : {}",
                            sujet, cibleMasquee, tentative, TENTATIVES_MAX, e.getMessage());
                }
            } catch (MessagingException | UnsupportedEncodingException e) {
                log.error("Email « {} » non envoyé à {} : construction MIME impossible ({})",
                        sujet, cibleMasquee, e.getMessage(), e);
                return;
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                log.error("Envoi de l'email « {} » vers {} interrompu", sujet, cibleMasquee);
                return;
            }
        }
    }

    private MimeMessage construireMessage(String destinataire, String sujet, String texte)
            throws MessagingException, UnsupportedEncodingException {
        MimeMessage mime = expediteur.createMimeMessage();
        String charset = StandardCharsets.UTF_8.name();
        mime.setFrom(new InternetAddress(adresseExpediteur,
                nomExpediteur.isEmpty() ? adresseExpediteur : nomExpediteur, charset));
        if (!adresseReponse.isEmpty()) {
            mime.setReplyTo(new InternetAddress[]{new InternetAddress(adresseReponse)});
        }
        mime.setRecipients(Message.RecipientType.TO, InternetAddress.parse(destinataire));
        mime.setSubject(sujet, charset);
        mime.setSentDate(new Date());

        // Multipart/alternative pur (texte brut + HTML simple) : sans enveloppe multipart/mixed inutile.
        MimeBodyPart partieTexte = new MimeBodyPart();
        partieTexte.setText(texte, charset, "plain");
        MimeBodyPart partieHtml = new MimeBodyPart();
        partieHtml.setContent(convertirEnHtml(texte), "text/html; charset=" + charset);

        MimeMultipart alternatif = new MimeMultipart("alternative");
        alternatif.addBodyPart(partieTexte);
        alternatif.addBodyPart(partieHtml);
        mime.setContent(alternatif);
        return mime;
    }

    private static String convertirEnHtml(String texte) {
        String echappe = texte
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
        // Rend les liens http(s) cliquables sans altérer le fragment (#token=...).
        String avecLiens = echappe.replaceAll("(https?://\\S+)", "<a href=\"$1\" style=\"color:#4f46e5;\">$1</a>");
        String paragraphes = avecLiens.replace("\r\n", "\n").replace("\n", "<br>\n");
        return """
                <!DOCTYPE html>
                <html lang="fr">
                <body style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#1e293b;margin:0;padding:16px;">
                  <div style="max-width:560px;margin:0 auto;border:1px solid #e2e8f0;border-radius:8px;padding:24px;">
                    %s
                  </div>
                </body>
                </html>
                """.formatted(paragraphes);
    }

    static String masquerEmail(String email) {
        if (email == null) {
            return "?";
        }
        int arobase = email.indexOf('@');
        if (arobase <= 1) {
            return "***" + (arobase >= 0 ? email.substring(arobase) : "");
        }
        return email.charAt(0) + "***" + email.substring(arobase);
    }

    @PreDestroy
    void arreter() {
        file.shutdown();
    }
}
