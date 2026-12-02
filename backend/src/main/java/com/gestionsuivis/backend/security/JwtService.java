package com.gestionsuivis.backend.security;

import com.gestionsuivis.backend.entity.Utilisateur;
import lombok.RequiredArgsConstructor;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

/**
 * Émission des JWT signés en HS256. Le jeton contient l'identifiant (sujet),
 * l'organisation, l'email et le rôle ; l'utilisateur est rechargé à chaque requête
 * dans son organisation.
 */
@Service
@RequiredArgsConstructor
public class JwtService {

    public static final String EMETTEUR = "gestion-suivis";
    public static final String CLAIM_ROLE = "role";
    public static final String CLAIM_EMAIL = "email";
    public static final String CLAIM_ORGANISATION = "org";

    private final JwtEncoder encodeur;
    private final SecuriteProperties proprietes;
    private final Clock horloge;

    /** Durée d'une session « Se souvenir de moi ». */
    public static final Duration DUREE_LONGUE = Duration.ofDays(14);
    /** Version du mot de passe : un jeton émis avant un changement est refusé. */
    public static final String CLAIM_VERSION = "ver";

    public String generer(Utilisateur utilisateur) {
        return generer(utilisateur, proprietes.dureeJeton());
    }

    public String generer(Utilisateur utilisateur, Duration duree) {
        Instant maintenant = horloge.instant();
        JwtClaimsSet revendications = JwtClaimsSet.builder()
                .issuer(EMETTEUR)
                .subject(utilisateur.getId().toString())
                .issuedAt(maintenant)
                .expiresAt(maintenant.plus(duree))
                .claim(CLAIM_ORGANISATION, utilisateur.getOrganisationId().toString())
                .claim(CLAIM_EMAIL, utilisateur.getEmail())
                .claim(CLAIM_ROLE, utilisateur.getRole().name())
                .claim(CLAIM_VERSION, utilisateur.getVersionJeton())
                .build();
        JwsHeader entete = JwsHeader.with(MacAlgorithm.HS256).build();
        return encodeur.encode(JwtEncoderParameters.from(entete, revendications)).getTokenValue();
    }
}
