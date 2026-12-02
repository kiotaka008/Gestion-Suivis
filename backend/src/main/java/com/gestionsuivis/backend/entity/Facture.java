package com.gestionsuivis.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.UuidGenerator;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Facture d'abonnement : table {@code invoices}, montant en euros. Table commune à toutes les
 * organisations (console éditeur) : les accès clients filtrent toujours sur l'organisation.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "invoices")
public class Facture {

    @Id
    @UuidGenerator
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @Column(name = "number", nullable = false, length = 30, updatable = false)
    private String numero;

    @Column(name = "organization_id", nullable = false, updatable = false)
    private UUID organisationId;

    @Convert(converter = Plan.Convertisseur.class)
    @Column(name = "plan", nullable = false, length = 20)
    private Plan plan;

    @Column(name = "amount", nullable = false)
    private int montant;

    @Convert(converter = StatutFacture.Convertisseur.class)
    @Column(name = "status", nullable = false, length = 20)
    private StatutFacture statut = StatutFacture.EN_ATTENTE;

    /** Premier jour du mois facturé. */
    @Column(name = "period", nullable = false, updatable = false)
    private LocalDate periode;

    @Column(name = "issued_at", nullable = false)
    private Instant emiseLe;

    @Column(name = "due_at", nullable = false)
    private Instant echeance;

    @Column(name = "paid_at")
    private Instant payeeLe;
}
