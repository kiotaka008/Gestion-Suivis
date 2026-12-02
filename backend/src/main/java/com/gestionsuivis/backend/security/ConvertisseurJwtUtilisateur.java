package com.gestionsuivis.backend.security;

import com.gestionsuivis.backend.config.ExecuteurOrganisation;
import com.gestionsuivis.backend.entity.Utilisateur;
import com.gestionsuivis.backend.repository.UtilisateurRepository;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Predicate;

/**
 * Transforme un JWT valide en utilisateur connecté, en rechargeant le compte
 * depuis la base dans l'organisation indiquée par le jeton : un compte supprimé,
 * désactivé ou d'une autre organisation est refusé (401) même si le jeton n'a pas
 * expiré, et le rôle courant fait foi.
 */
public class ConvertisseurJwtUtilisateur implements Converter<Jwt, AbstractAuthenticationToken> {

    private final UtilisateurRepository utilisateurs;
    private final ExecuteurOrganisation executeur;
    /** Jeton annulé par une déconnexion ? */
    private final Predicate<String> revoque;

    public ConvertisseurJwtUtilisateur(UtilisateurRepository utilisateurs, ExecuteurOrganisation executeur) {
        this(utilisateurs, executeur, jeton -> false);
    }

    public ConvertisseurJwtUtilisateur(UtilisateurRepository utilisateurs, ExecuteurOrganisation executeur,
                                       Predicate<String> revoque) {
        this.utilisateurs = utilisateurs;
        this.executeur = executeur;
        this.revoque = revoque;
    }

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        if (revoque.test(jwt.getTokenValue())) {
            throw new InvalidBearerTokenException("Session fermée.");
        }
        UUID id = uuid(jwt.getSubject());
        UUID organisation = uuid(jwt.getClaimAsString(JwtService.CLAIM_ORGANISATION));
        Optional<Utilisateur> trouve = executeur.lire(organisation, () -> utilisateurs.findById(id));
        Utilisateur utilisateur = trouve
                .filter(Utilisateur::isActif)
                .filter(u -> organisation.equals(u.getOrganisationId()))
                .filter(u -> u.getVersionJeton() == version(jwt))
                .orElseThrow(() -> new InvalidBearerTokenException("Compte inexistant ou désactivé."));
        UtilisateurConnecte principal = new UtilisateurConnecte(utilisateur.getId(), utilisateur.getEmail(),
                utilisateur.getRole(), utilisateur.getOrganisationId());
        return UsernamePasswordAuthenticationToken.authenticated(principal, null,
                List.of(new SimpleGrantedAuthority("ROLE_" + utilisateur.getRole().name())));
    }

    /** Version du mot de passe à l'émission du jeton (0 pour un jeton antérieur à ce contrôle). */
    private static int version(Jwt jwt) {
        return jwt.getClaim(JwtService.CLAIM_VERSION) instanceof Number n ? n.intValue() : 0;
    }

    private static UUID uuid(String valeur) {
        try {
            return UUID.fromString(valeur);
        } catch (IllegalArgumentException | NullPointerException e) {
            throw new InvalidBearerTokenException("Jeton invalide.");
        }
    }
}
