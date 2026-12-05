package com.gestionsuivis.backend.dto.auth;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.gestionsuivis.backend.dto.OctetsBcrypt;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@JsonIgnoreProperties(ignoreUnknown = true)
public record CompleterReinitialisationRequest(
        @NotBlank(message = "La vérification est incomplète.")
        @Size(max = 100, message = "La vérification est invalide.") String resetToken,
        @NotBlank(message = "Le nouveau mot de passe est obligatoire.")
        @OctetsBcrypt
        @Size(min = 8, max = 72, message = "Le mot de passe doit contenir entre 8 et 72 caractères.")
        String newPassword) {

    @Override
    public String toString() {
        return "CompleterReinitialisationRequest[resetToken=***, newPassword=***]";
    }
}
