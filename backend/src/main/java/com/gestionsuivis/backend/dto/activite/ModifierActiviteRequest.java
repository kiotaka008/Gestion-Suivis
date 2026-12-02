package com.gestionsuivis.backend.dto.activite;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.gestionsuivis.backend.entity.Priorite;
import com.gestionsuivis.backend.entity.StatutActivite;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.Set;
import java.util.UUID;

/**
 * Corps de {@code PATCH /api/activities/{id}} ({@code Partial<Activity>} du frontend).
 * Un champ absent ou {@code null} n'est pas modifié.
 * <p>
 * La personne affectée (sans droit de gestion) ne peut modifier que
 * {@code status} et {@code progress}.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record ModifierActiviteRequest(
        // Absent ou null : non modifié. Fourni : au moins un caractère autre qu'un espace
        // (même règle que trim() du service et que la contrainte BTRIM(title) <> '' de la base).
        @Pattern(regexp = "(?s).*[^\\x00-\\x20].*", message = "Le titre de l'activité ne peut pas être vide.")
        @Size(max = 255, message = "Le titre ne doit pas dépasser 255 caractères.")
        String title,

        @Size(max = 5000, message = "La description ne doit pas dépasser 5000 caractères.")
        String description,

        StatutActivite status,
        Priorite priority,
        UUID assigneeId,
        LocalDate startDate,
        LocalDate dueDate,

        @Min(value = 0, message = "L'avancement doit être compris entre 0 et 100.")
        @Max(value = 100, message = "L'avancement doit être compris entre 0 et 100.")
        Integer progress,

        /** Champs à vider : {@code dueDate}, {@code startDate}, {@code assigneeId}, {@code description}. */
        Set<@Pattern(regexp = "dueDate|startDate|assigneeId|description", message = "Champ non effaçable.") String>
                clearFields) {

    public ModifierActiviteRequest(String title, String description, StatutActivite status, Priorite priority,
                                   UUID assigneeId, LocalDate startDate, LocalDate dueDate, Integer progress) {
        this(title, description, status, priority, assigneeId, startDate, dueDate, progress, null);
    }

    public boolean efface(String champ) {
        return clearFields != null && clearFields.contains(champ);
    }

    /** {@code true} si la requête ne touche que les champs autorisés à la personne affectée. */
    public boolean limiteeAuSuivi() {
        return title == null && description == null && priority == null && assigneeId == null
                && startDate == null && dueDate == null && (clearFields == null || clearFields.isEmpty());
    }
}
