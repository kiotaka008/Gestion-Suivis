package com.gestionsuivis.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;

/** JWT annulé par une déconnexion : table {@code revoked_tokens}, conservé jusqu'à son expiration. */
@Getter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "revoked_tokens")
public class JetonRevoque {

    /** Hachage SHA-256 du jeton, jamais le jeton lui-même. */
    @Id
    @Column(name = "token_hash", nullable = false, updatable = false, length = 64)
    private String hache;

    @Column(name = "expires_at", nullable = false, updatable = false)
    private Instant expiration;
}
