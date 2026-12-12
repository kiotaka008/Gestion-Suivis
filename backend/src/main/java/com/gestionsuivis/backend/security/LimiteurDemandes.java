package com.gestionsuivis.backend.security;

import com.gestionsuivis.backend.exception.TropDeTentativesException;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Limite le nombre de demandes publiques (mot de passe oublié, inscription) sur une heure
 * glissante. Compteurs en mémoire, propres à chaque instance, en nombre borné.
 */
@Component
@RequiredArgsConstructor
public class LimiteurDemandes {

    public static final Duration FENETRE = Duration.ofHours(1);
    private static final int MAX_CLES = 50_000;

    private final ConcurrentHashMap<String, Deque<Instant>> demandes = new ConcurrentHashMap<>();
    private final Clock horloge;

    /** Compte la demande ; 429 si {@code maximum} est déjà atteint pour cette clé. */
    public void verifier(String cle, int maximum) {
        Instant maintenant = horloge.instant();
        Instant limite = maintenant.minus(FENETRE);
        if (demandes.size() >= MAX_CLES && !demandes.containsKey(cle)) {
            nettoyer();
            if (demandes.size() >= MAX_CLES) {
                throw new TropDeTentativesException(Duration.ofMinutes(5), "Service occupé. Réessayez plus tard.");
            }
        }
        Duration[] attente = {null};
        demandes.compute(cle, (k, existantes) -> {
            Deque<Instant> dates = existantes == null ? new ArrayDeque<>() : existantes;
            while (!dates.isEmpty() && !dates.peekFirst().isAfter(limite)) {
                dates.pollFirst();
            }
            if (dates.size() >= maximum) {
                attente[0] = Duration.between(maintenant, dates.peekFirst().plus(FENETRE));
            } else {
                dates.addLast(maintenant);
            }
            return dates;
        });
        if (attente[0] != null) {
            throw new TropDeTentativesException(attente[0], "Trop de demandes. Réessayez plus tard.");
        }
    }

    @Scheduled(fixedDelay = 600_000, initialDelay = 600_000)
    public void nettoyer() {
        Instant limite = horloge.instant().minus(FENETRE);
        demandes.keySet().forEach(cle -> demandes.computeIfPresent(cle,
                (k, dates) -> dates.isEmpty() || !dates.peekLast().isAfter(limite) ? null : dates));
    }
}
