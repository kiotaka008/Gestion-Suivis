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

/**
 * Jeton de réinitialisation du mot de passe : table {@code password_reset_tokens}. Seul le
 * hachage SHA-256 est stocké. Table lue avant authentification : ni {@code @TenantId}, ni RLS.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "password_reset_tokens")
public class JetonReinitialisation {

    @Id
    @UuidGenerator
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @Column(name = "organization_id", nullable = false, updatable = false)
    private UUID organisationId;

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID utilisateurId;

    @Column(name = "token_hash", nullable = false, updatable = false, length = 64)
    private String hache;

    @Column(name = "expires_at", nullable = false)
    private Instant expiration;

    @Column(name = "used_at")
    private Instant utiliseLe;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant dateCreation;
}
