package com.gestionsuivis.backend.dto.organisation;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.gestionsuivis.backend.dto.OctetsBcrypt;
import com.gestionsuivis.backend.entity.Plan;
import com.gestionsuivis.backend.entity.StatutFacture;
import com.gestionsuivis.backend.entity.StatutOrganisation;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/** Corps et réponses des routes d'organisation et de facturation (types Organization et Invoice du frontend). */
public final class OrganisationDto {

    private OrganisationDto() {
    }

    public record Reponse(UUID id, String name, String slug, Plan plan, Plan requestedPlan, StatutOrganisation status,
                          int seats, long seatsUsed, int mrr, long activeProjects, String ownerName, String ownerEmail,
                          String country, String contactEmail, String website, Instant createdAt,
                          LocalDate renewalDate) {
    }

    public record FactureReponse(UUID id, String number, UUID organizationId, String organizationName, Plan plan,
                                 int amount, StatutFacture status, Instant issuedAt, Instant dueAt, Instant paidAt) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Modifier(
            @Pattern(regexp = "(?s).*[^\\x00-\\x20].*", message = "Le nom de l'organisation ne peut pas être vide.")
            @Size(max = 255, message = "Le nom ne doit pas dépasser 255 caractères.") String name,
            @Email(message = "L'email n'est pas valide.")
            @Size(max = 255, message = "L'email ne doit pas dépasser 255 caractères.") String contactEmail,
            @Size(max = 100, message = "Le pays ne doit pas dépasser 100 caractères.") String country,
            @Pattern(regexp = "^$|^https?://[^\\s]+$", message = "Le site web doit commencer par http:// ou https://.")
            @Size(max = 255, message = "Le site web ne doit pas dépasser 255 caractères.") String website) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record DemanderPlan(@NotNull(message = "Le plan est obligatoire.") Plan plan) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Supprimer(@NotBlank(message = "Le mot de passe est obligatoire.")
                            @Size(max = 100, message = "Le mot de passe est trop long.") String password) {
        @Override
        public String toString() {
            return "Supprimer[password=***]";
        }
    }

    /** Création par l'éditeur : l'administrateur reçoit un lien pour choisir son mot de passe. */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Creer(
            @NotBlank(message = "Le nom de l'organisation est obligatoire.")
            @Size(max = 255, message = "Le nom ne doit pas dépasser 255 caractères.") String name,
            @Size(max = 255, message = "Le nom ne doit pas dépasser 255 caractères.") String ownerName,
            @NotBlank(message = "L'email de l'administrateur est obligatoire.")
            @Email(message = "L'email n'est pas valide.")
            @Size(max = 255, message = "L'email ne doit pas dépasser 255 caractères.") String ownerEmail,
            @Size(max = 100, message = "Le pays ne doit pas dépasser 100 caractères.") String country,
            Plan plan,
            @Min(value = 1, message = "Le nombre de sièges doit être supérieur à 0.")
            @Max(value = 100000, message = "Le nombre de sièges est trop élevé.") Integer seats) {
    }

    /** Modification par l'éditeur ; un champ absent n'est pas modifié. */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ModifierParEditeur(
            Plan plan,
            StatutOrganisation status,
            @Min(value = 1, message = "Le nombre de sièges doit être supérieur à 0.")
            @Max(value = 100000, message = "Le nombre de sièges est trop élevé.") Integer seats) {
    }

    /** Inscription d'une entreprise : crée l'organisation (en essai) et son administrateur. */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record InscrireEntreprise(
            @NotBlank(message = "Le nom de l'entreprise est obligatoire.")
            @Size(max = 255, message = "Le nom ne doit pas dépasser 255 caractères.") String company,
            @NotBlank(message = "Le nom est obligatoire.")
            @Size(max = 255, message = "Le nom ne doit pas dépasser 255 caractères.") String name,
            @NotBlank(message = "L'email est obligatoire.")
            @Email(message = "L'email n'est pas valide.")
            @Size(max = 255, message = "L'email ne doit pas dépasser 255 caractères.") String email,
            @NotBlank(message = "Le mot de passe est obligatoire.")
            @OctetsBcrypt
            @Size(min = 8, max = 72, message = "Le mot de passe doit contenir entre 8 et 72 caractères.") String password) {
        @Override
        public String toString() {
            return "InscrireEntreprise[company=" + company + ", password=***]";
        }
    }

    /** {@code organization} : identifiant à conserver si le même email existe dans plusieurs organisations. */
    public record EntrepriseInscrite(String organization, String organizationName) {
    }
}
