package com.gestionsuivis.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Paramètres globaux du SaaS : table {@code platform_settings} (une seule ligne, id 1). */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "platform_settings")
public class ParametresPlateforme {

    public static final Integer ID = 1;

    @Id
    @Column(name = "id", nullable = false)
    private Integer id = ID;

    @Column(name = "name", nullable = false, length = 100)
    private String nom = "ALTIORA-PREST";

    @Column(name = "domain", nullable = false)
    private String domaine = "altiora-prest.com";

    @Column(name = "support_email", nullable = false)
    private String emailSupport = "support@altiora-prest.com";

    @Column(name = "trial_days", nullable = false)
    private int joursEssai = 14;

    @Column(name = "currency", nullable = false, length = 3)
    private String devise = "MGA";

    @Column(name = "self_signup", nullable = false)
    private boolean inscriptionEntreprise = true;

    @Column(name = "ai_assistant", nullable = false)
    private boolean assistantIa = true;

    @Column(name = "maintenance", nullable = false)
    private boolean maintenance;
}
