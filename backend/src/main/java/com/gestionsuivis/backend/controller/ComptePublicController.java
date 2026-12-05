package com.gestionsuivis.backend.controller;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.gestionsuivis.backend.dto.OctetsBcrypt;
import com.gestionsuivis.backend.dto.auth.CompleterReinitialisationRequest;
import com.gestionsuivis.backend.dto.auth.VerificationCodeRequest;
import com.gestionsuivis.backend.dto.auth.VerificationCodeResponse;
import com.gestionsuivis.backend.dto.organisation.OrganisationDto;
import com.gestionsuivis.backend.exception.ServiceIndisponibleException;
import com.gestionsuivis.backend.security.LimiteurConnexion;
import com.gestionsuivis.backend.security.LimiteurDemandes;
import com.gestionsuivis.backend.security.SecuriteProperties;
import com.gestionsuivis.backend.service.compte.ReinitialisationService;
import com.gestionsuivis.backend.service.compte.ServiceEmail;
import com.gestionsuivis.backend.service.plateforme.OrganisationService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/** Routes publiques du compte : configuration, mot de passe oublié, inscription d'une entreprise. */
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class ComptePublicController {

    static final int DEMANDES_PAR_EMAIL = 3;
    static final int DEMANDES_PAR_IP = 20;
    static final int INSCRIPTIONS_PAR_IP = 5;

    private final ReinitialisationService reinitialisation;
    private final OrganisationService organisations;
    private final ServiceEmail emails;
    private final LimiteurDemandes limiteur;
    private final SecuriteProperties securite;

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Demande(@NotBlank(message = "L'email est obligatoire.") @Email(message = "L'email n'est pas valide.")
                          @Size(max = 255, message = "L'email ne doit pas dépasser 255 caractères.") String email) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Reinitialisation(
            @NotBlank(message = "Le lien est incomplet.") @Size(max = 100, message = "Le lien est invalide.") String token,
            @NotBlank(message = "Le nouveau mot de passe est obligatoire.")
            @OctetsBcrypt
            @Size(min = 8, max = 72, message = "Le mot de passe doit contenir entre 8 et 72 caractères.")
            String newPassword) {
        @Override
        public String toString() {
            return "Reinitialisation[token=***, newPassword=***]";
        }
    }

    /** Ce que l'écran de connexion peut proposer. */
    @GetMapping("/config")
    public Map<String, Object> configuration() {
        var parametres = organisations.parametres();
        return Map.of("registrationEnabled", securite.inscriptionOuverte(),
                "companySignupEnabled", parametres.isInscriptionEntreprise(),
                "passwordResetEnabled", emails.estSmtpActif(),
                "aiAssistantEnabled", parametres.isAssistantIa());
    }

    /** 202 dans tous les cas : la réponse ne dit pas si un compte existe. */
    @PostMapping("/forgot-password")
    public ResponseEntity<Void> motDePasseOublie(@Valid @RequestBody Demande demande, HttpServletRequest http) {
        if (!emails.estSmtpActif()) {
            throw new ServiceIndisponibleException("L'envoi d'emails n'est pas configuré. Contactez un administrateur.");
        }
        limiteur.verifierRecuperation(LimiteurConnexion.normaliserEmail(demande.email()), http.getRemoteAddr());
        reinitialisation.demanderCode(demande.email());
        return ResponseEntity.accepted().build();
    }

    @PostMapping("/verify-reset-code")
    public VerificationCodeResponse verifierCode(@Valid @RequestBody VerificationCodeRequest requete,
                                                   HttpServletRequest http) {
        limiteur.verifier("verification-code-ip:" + http.getRemoteAddr(), DEMANDES_PAR_IP);
        return new VerificationCodeResponse(reinitialisation.verifierCode(requete.email(), requete.code()));
    }

    @PostMapping("/complete-password-reset")
    public ResponseEntity<Void> completerReinitialisation(
            @Valid @RequestBody CompleterReinitialisationRequest requete) {
        reinitialisation.completerReinitialisation(requete.resetToken(), requete.newPassword());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Void> reinitialiser(@Valid @RequestBody Reinitialisation requete, HttpServletRequest http) {
        limiteur.verifier("reinit-ip:" + http.getRemoteAddr(), DEMANDES_PAR_IP);
        reinitialisation.reinitialiser(requete.token(), requete.newPassword());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/register-company")
    public ResponseEntity<OrganisationDto.EntrepriseInscrite> inscrireEntreprise(
            @Valid @RequestBody OrganisationDto.InscrireEntreprise requete, HttpServletRequest http) {
        limiteur.verifier("inscription-ip:" + http.getRemoteAddr(), INSCRIPTIONS_PAR_IP);
        return ResponseEntity.status(HttpStatus.CREATED).body(organisations.inscrire(requete));
    }
}
