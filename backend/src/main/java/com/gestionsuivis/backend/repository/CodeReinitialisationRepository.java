package com.gestionsuivis.backend.repository;

import com.gestionsuivis.backend.entity.CodeReinitialisation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Codes de récupération ; cette table est consultée avant authentification et n'est pas soumise au RLS. */
public interface CodeReinitialisationRepository extends JpaRepository<CodeReinitialisation, UUID> {

    List<CodeReinitialisation> findByEmailHacheAndCodeHacheIsNotNullAndUtiliseLeIsNullAndInvalideLeIsNullAndExpirationAfterAndTentativesLessThanOrderByDateCreationDesc(
            String emailHache, Instant maintenant, int tentatives);

    Optional<CodeReinitialisation> findByJetonReinitialisationHacheAndTermineLeIsNullAndExpirationAfter(
            String jetonHache, Instant maintenant);

    @Modifying
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    @Query("update CodeReinitialisation c set c.tentatives = c.tentatives + 1 "
            + "where c.id = :id and c.tentatives < 5 and c.codeHache is not null "
            + "and c.utiliseLe is null and c.invalideLe is null and c.expiration > :maintenant")
    int incrementerTentatives(@Param("id") UUID id, @Param("maintenant") Instant maintenant);

    @Modifying
    @Query("update CodeReinitialisation c set c.codeHache = null, c.utiliseLe = :maintenant, "
            + "c.verifieLe = :maintenant, c.jetonReinitialisationHache = :jeton "
            + "where c.id = :id and c.tentatives < 5 and c.codeHache is not null "
            + "and c.utiliseLe is null and c.invalideLe is null and c.expiration > :maintenant")
    int verifierCode(@Param("id") UUID id, @Param("maintenant") Instant maintenant,
                     @Param("jeton") String jetonHache);

    @Modifying
    @Query("update CodeReinitialisation c set c.jetonReinitialisationHache = null, c.termineLe = :maintenant "
            + "where c.id = :id and c.jetonReinitialisationHache = :jeton and c.verifieLe is not null "
            + "and c.termineLe is null and c.expiration > :maintenant")
    int consommerJeton(@Param("id") UUID id, @Param("jeton") String jetonHache,
                       @Param("maintenant") Instant maintenant);

    @Modifying
    @Query("update CodeReinitialisation c set c.invalideLe = :maintenant "
            + "where c.utilisateurId = :utilisateur and c.invalideLe is null "
            + "and c.termineLe is null and c.expiration > :maintenant")
    int invaliderUtilisateur(@Param("utilisateur") UUID utilisateurId, @Param("maintenant") Instant maintenant);

    @Modifying
    @Query("update CodeReinitialisation c set c.invalideLe = :maintenant "
            + "where c.id = :id and c.invalideLe is null")
    int invalider(@Param("id") UUID id, @Param("maintenant") Instant maintenant);

    @Modifying
    @Query("delete from CodeReinitialisation c where c.expiration < :avant")
    int purger(@Param("avant") Instant avant);
}
