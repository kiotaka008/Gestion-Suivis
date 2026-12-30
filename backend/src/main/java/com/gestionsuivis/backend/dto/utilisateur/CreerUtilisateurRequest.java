package com.gestionsuivis.backend.dto.utilisateur;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.gestionsuivis.backend.dto.OctetsBcrypt;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.gestionsuivis.backend.entity.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

/**
 * Création d'un utilisateur par un administrateur ({@code POST /api/users}), dans
 * l'organisation de l'administrateur. Le mot de passe est facultatif : s'il est absent,
 * un secret aléatoire est généré et le membre choisit son mot de passe via le lien
 * d'invitation envoyé par email.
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

        @OctetsBcrypt
        @Size(min = 8, max = 100, message = "Le mot de passe doit contenir entre 8 et 100 caractères.")
        String password,

        UUID projectId,

        @JsonProperty("isActive") Boolean isActive) {

    public CreerUtilisateurRequest(String name, String email, Role role, String password, Boolean isActive) {
        this(name, email, role, password, null, isActive);
    }

    @Override
    public String toString() {
        return "CreerUtilisateurRequest[name=" + name + ", email=" + email + ", role=" + role
                + ", password=***, projectId=" + projectId + ", isActive=" + isActive + "]";
    }
}
