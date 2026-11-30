package com.gestionsuivis.backend.repository;

import com.gestionsuivis.backend.entity.JetonReinitialisation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/** Jetons de réinitialisation du mot de passe. */
public interface JetonReinitialisationRepository extends JpaRepository<JetonReinitialisation, UUID> {

    Optional<JetonReinitialisation> findByHache(String hache);

    /** Consomme le jeton une seule fois, même si deux requêtes arrivent ensemble (1 ou 0 ligne). */
    @Modifying
    @Query("update JetonReinitialisation j set j.utiliseLe = :instant "
            + "where j.id = :id and j.utiliseLe is null and j.expiration > :instant")
    int consommer(@Param("id") UUID id, @Param("instant") Instant instant);

    /** Invalide les jetons encore utilisables d'un compte. */
    @Modifying
    @Query("update JetonReinitialisation j set j.utiliseLe = :instant "
            + "where j.utilisateurId = :utilisateur and j.utiliseLe is null")
    int invalider(@Param("utilisateur") UUID utilisateurId, @Param("instant") Instant instant);

    @Modifying
    @Query("delete from JetonReinitialisation j where j.expiration < :avant")
    int purger(@Param("avant") Instant avant);
}
