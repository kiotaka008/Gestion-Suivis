package com.gestionsuivis.backend.repository;

import com.gestionsuivis.backend.entity.Facture;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/** Factures, toutes organisations confondues. */
public interface FactureRepository extends JpaRepository<Facture, UUID> {

    List<Facture> findAllByOrderByEmiseLeDesc();

    List<Facture> findByOrganisationIdOrderByEmiseLeDesc(UUID organisationId);

    boolean existsByOrganisationIdAndPeriode(UUID organisationId, LocalDate periode);

    @Query(value = "select nextval('invoice_number_seq')", nativeQuery = true)
    long numeroSuivant();
}
