package com.gestionsuivis.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.UuidGenerator;

import java.time.Instant;
import java.util.UUID;

/** Défi de récupération par code ; les codes sont protégés par HMAC et jamais stockés en clair. */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "password_reset_codes")
public class CodeReinitialisation {

    @Id
    @UuidGenerator
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @Column(name = "organization_id", nullable = false, updatable = false)
    private UUID organisationId;

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID utilisateurId;

    @Column(name = "email_hash", nullable = false, updatable = false, length = 64)
    private String emailHache;

    @Column(name = "code_hash", length = 64)
    private String codeHache;

    @Column(name = "reset_token_hash", length = 64)
    private String jetonReinitialisationHache;

    @Column(name = "expires_at", nullable = false)
    private Instant expiration;

    @Column(name = "attempts", nullable = false)
    private int tentatives;

    @Column(name = "verified_at")
    private Instant verifieLe;

    @Column(name = "used_at")
    private Instant utiliseLe;

    @Column(name = "completed_at")
    private Instant termineLe;

    @Column(name = "invalidated_at")
    private Instant invalideLe;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant dateCreation;
}
