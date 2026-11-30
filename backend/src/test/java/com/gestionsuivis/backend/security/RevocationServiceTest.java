package com.gestionsuivis.backend.security;

import com.gestionsuivis.backend.dto.OctetsBcrypt;
import com.gestionsuivis.backend.repository.JetonRevoqueRepository;
import com.gestionsuivis.backend.repository.UtilisateurRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;

import java.time.Clock;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/** Déconnexion : jeton annulé ; mot de passe : limite de BCrypt. */
class RevocationServiceTest {

    private final JetonRevoqueRepository jetons = mock(JetonRevoqueRepository.class);
    private final JwtDecoder decodeur = mock(JwtDecoder.class);
    private final RevocationService service = new RevocationService(jetons, decodeur, Clock.systemUTC());

    @Test
    void jetonValide_hacheEtConserveJusquASonExpiration() {
        Instant expiration = Instant.parse("2026-12-01T10:00:00Z");
        when(decodeur.decode("jeton")).thenReturn(jwt("jeton", expiration));

        service.revoquer("jeton");

        verify(jetons).save(argThat(j -> j.getExpiration().equals(expiration) && j.getHache().length() == 64
                && !j.getHache().contains("jeton")));
    }

    @Test
    void jetonInvalide_rienEnregistre() {
        when(decodeur.decode("faux")).thenThrow(new BadJwtException("invalide"));
        service.revoquer("faux");
        verify(jetons, never()).save(any());
    }

    @Test
    void jetonRevoque_refuseAvantToutAccesAuCompte() {
        UtilisateurRepository utilisateurs = mock(UtilisateurRepository.class);
        ConvertisseurJwtUtilisateur convertisseur = new ConvertisseurJwtUtilisateur(utilisateurs, null, j -> true);
        assertThatThrownBy(() -> convertisseur.convert(jwt("jeton", Instant.now().plusSeconds(60))))
                .isInstanceOf(InvalidBearerTokenException.class);
        verifyNoInteractions(utilisateurs);
    }

    @Test
    void motDePasse_limiteEnOctets() {
        OctetsBcrypt.Validateur validateur = new OctetsBcrypt.Validateur();
        assertThat(validateur.isValid("a".repeat(72), null)).isTrue();
        assertThat(validateur.isValid("a".repeat(73), null)).isFalse();
        assertThat(validateur.isValid("é".repeat(37), null)).isFalse();
    }

    private static Jwt jwt(String valeur, Instant expiration) {
        return Jwt.withTokenValue(valeur).header("alg", "HS256").subject("x")
                .issuedAt(expiration.minusSeconds(3600)).expiresAt(expiration).build();
    }
}
