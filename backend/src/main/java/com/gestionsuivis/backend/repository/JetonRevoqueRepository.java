package com.gestionsuivis.backend.repository;

import com.gestionsuivis.backend.entity.JetonRevoque;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;

/** Jetons annulés par une déconnexion. */
public interface JetonRevoqueRepository extends JpaRepository<JetonRevoque, String> {

    @Modifying
    @Query("delete from JetonRevoque j where j.expiration < :instant")
    int purger(@Param("instant") Instant instant);
}
