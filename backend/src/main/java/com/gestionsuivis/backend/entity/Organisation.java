package com.gestionsuivis.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.annotations.UuidGenerator;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Organisation cliente (tenant) : table {@code organizations}. Toutes les autres
 * données portent un {@code organization_id} ; la table n'est pas soumise au RLS.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "organizations")
public class Organisation {

    @Id
    @UuidGenerator
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @Column(name = "name", nullable = false, length = 255)
    private String nom;

    @Column(name = "slug", nullable = false, unique = true, length = 100)
    private String slug;

    @Convert(converter = Plan.Convertisseur.class)
    @Column(name = "plan", nullable = false, length = 20)
    private Plan plan = Plan.PRO;

    /** Changement de plan demandé par le client, en attente de validation par l'éditeur. */
    @Convert(converter = Plan.Convertisseur.class)
    @Column(name = "requested_plan", length = 20)
    private Plan planDemande;

    @Convert(converter = StatutOrganisation.Convertisseur.class)
    @Column(name = "status", nullable = false, length = 20)
    private StatutOrganisation statut = StatutOrganisation.ACTIVE;

    /** Nombre maximal de comptes actifs. */
    @Column(name = "seats", nullable = false)
    private int sieges = 25;

    @Column(name = "country", length = 100)
    private String pays;

    @Column(name = "contact_email", length = 255)
    private String emailContact;

    @Column(name = "website", length = 255)
    private String siteWeb;

    @Column(name = "renewal_date")
    private LocalDate dateRenouvellement;

    /** Organisation de l'éditeur (équipe de la console) : jamais listée ni rejointe comme un client. */
    @Column(name = "is_platform", nullable = false, updatable = false)
    private boolean plateforme;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant dateCreation;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant dateModification;
}
