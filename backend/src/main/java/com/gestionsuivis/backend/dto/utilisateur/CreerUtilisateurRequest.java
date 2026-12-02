package com.gestionsuivis.backend.dto.utilisateur;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.gestionsuivis.backend.dto.OctetsBcrypt;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.gestionsuivis.backend.entity.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Création d'un utilisateur par un administrateur ({@code POST /api/users}), dans
 * l'organisation de l'administrateur. Correspond à {@code CreateUserModal} du
 * frontend, avec en plus le mot de passe initial (obligatoire).
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record CreerUtilisateurRequest(
        @NotBlank(message = "Le nom est obligatoire.")
        @Size(max = 255, message = "Le nom ne doit pas dépasser 255 caractères.")
        String name,

        @NotBlank(message = "L'email est obligatoire.")
        @Email(message = "L'email n'est pas valide.")
        @Size(max = 255, message = "L'email ne doit pas dépasser 255 caractères.")
        String email,

        @NotNull(message = "Le rôle est obligatoire.")
        Role role,

        @NotBlank(message = "Le mot de passe initial est obligatoire.")
        @OctetsBcrypt
        @Size(min = 8, max = 100, message = "Le mot de passe doit contenir entre 8 et 100 caractères.")
        String password,

        @JsonProperty("isActive") Boolean isActive) {

    @Override
    public String toString() {
        return "CreerUtilisateurRequest[name=" + name + ", email=" + email + ", role=" + role
                + ", password=***, isActive=" + isActive + "]";
    }
}
