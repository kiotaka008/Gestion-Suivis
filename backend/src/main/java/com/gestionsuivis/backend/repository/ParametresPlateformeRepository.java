package com.gestionsuivis.backend.repository;

import com.gestionsuivis.backend.entity.ParametresPlateforme;
import org.springframework.data.jpa.repository.JpaRepository;

/** Paramètres globaux (ligne unique). */
public interface ParametresPlateformeRepository extends JpaRepository<ParametresPlateforme, Integer> {
}
