package com.gestionsuivis.backend.security;

import com.gestionsuivis.backend.entity.JetonRevoque;
import com.gestionsuivis.backend.repository.JetonRevoqueRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.util.HexFormat;

/** Annulation d'un JWT à la déconnexion : une copie du jeton n'est plus acceptée. */
@Service
@RequiredArgsConstructor
public class RevocationService {

    private final JetonRevoqueRepository jetons;
    private final JwtDecoder decodeur;
    private final Clock horloge;

    /** Seul un jeton valide est enregistré : la route est publique et ne doit pas remplir la table. */
    @Transactional
    public void revoquer(String jeton) {
        try {
            Jwt jwt = decodeur.decode(jeton);
            if (jwt.getExpiresAt() != null) {
                jetons.save(new JetonRevoque(hacher(jeton), jwt.getExpiresAt()));
            }
        } catch (JwtException e) {
            // Jeton expiré ou invalide : rien à annuler.
        }
    }

    @Transactional(readOnly = true)
    public boolean estRevoque(String jeton) {
        return jetons.existsById(hacher(jeton));
    }

    @Transactional
    @Scheduled(cron = "0 40 3 * * *")
    public void purger() {
        jetons.purger(horloge.instant());
    }

    private static String hacher(String jeton) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(jeton.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
