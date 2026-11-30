package com.gestionsuivis.backend.dto.plateforme;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.gestionsuivis.backend.dto.organisation.OrganisationDto;
import com.gestionsuivis.backend.entity.Plan;
import com.gestionsuivis.backend.entity.RolePlateforme;
import com.gestionsuivis.backend.entity.StatutFacture;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Corps et réponses de la console éditeur ({@code /api/platform}). Montants en euros. */
public final class PlateformeDto {

    private PlateformeDto() {
    }

    public record Statistiques(long organizations, long activeOrganizations, long trialOrganizations,
                               long suspendedOrganizations, long activeUsers, int mrr, int collectedThisMonth,
                               int pendingAmount, Serie revenue, List<RepartitionPlan> planDistribution,
                               List<OrganisationDto.Reponse> recentOrganizations, List<Alerte> alerts,
                               List<Evenement> activity) {
    }

    public record Serie(List<String> labels, List<Integer> data) {
    }

    /** {@code share} : part du revenu mensuel, en %. */
    public record RepartitionPlan(Plan id, long organizations, int mrr, int share) {
    }

    /** {@code type} : info, warning ou danger. */
    public record Alerte(String id, String type, String title, String description) {
    }

    public record Evenement(String id, String title, String description, Instant at) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ModifierFacture(@NotNull(message = "Le statut est obligatoire.") StatutFacture status) {
    }

    public record Membre(UUID id, String name, String email, RolePlateforme role,
                         @JsonProperty("isActive") boolean isActive, Instant lastActiveAt) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Inviter(
            @NotBlank(message = "Le nom est obligatoire.")
            @Size(max = 255, message = "Le nom ne doit pas dépasser 255 caractères.") String name,
            @NotBlank(message = "L'email est obligatoire.")
            @Email(message = "L'email n'est pas valide.")
            @Size(max = 255, message = "L'email ne doit pas dépasser 255 caractères.") String email,
            @NotNull(message = "Le rôle est obligatoire.") RolePlateforme role) {
    }

    /** Réponse et corps de PATCH (champ absent : inchangé). */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Parametres(
            @Size(min = 1, max = 100, message = "Le nom doit contenir entre 1 et 100 caractères.") String name,
            @Size(min = 1, max = 255, message = "Le domaine doit contenir entre 1 et 255 caractères.") String domain,
            @Email(message = "L'email n'est pas valide.")
            @Size(min = 1, max = 255, message = "L'email doit contenir entre 1 et 255 caractères.") String supportEmail,
            @Min(value = 0, message = "La durée d'essai doit être comprise entre 0 et 365 jours.")
            @Max(value = 365, message = "La durée d'essai doit être comprise entre 0 et 365 jours.") Integer trialDays,
            @Pattern(regexp = "MGA|EUR|USD", message = "La devise doit valoir MGA, EUR ou USD.") String currency,
            Boolean selfSignup,
            Boolean aiAssistant,
            Boolean maintenance) {
    }
}
