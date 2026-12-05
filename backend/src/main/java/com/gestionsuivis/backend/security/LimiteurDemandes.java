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
    private static final Duration JOUR = Duration.ofDays(1);
    private static final int MAX_DEMANDES_JOUR = 10;
    private static final Duration MINUTE = Duration.ofMinutes(1);
    private static final int MAX_DEMANDES_MINUTE = 1;
    private static final int MAX_DEMANDES_HEURE = 5;

    private final ConcurrentHashMap<String, Deque<Instant>> demandes = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, Deque<Instant>> demandesRecuperation = new ConcurrentHashMap<>();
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

    /** Applique les fenêtres glissantes de récupération au compte et à l'adresse IP. */
    public void verifierRecuperation(String email, String ip) {
        verifierRecuperationCle("oubli-email:" + email);
        verifierRecuperationCle("oubli-ip:" + (ip == null ? "inconnue" : ip.strip()));
    }

    private void verifierRecuperationCle(String cle) {
        Instant maintenant = horloge.instant();
        if (demandesRecuperation.size() >= MAX_CLES && !demandesRecuperation.containsKey(cle)) {
            nettoyer();
            if (demandesRecuperation.size() >= MAX_CLES) {
                throw new TropDeTentativesException(Duration.ofMinutes(5), "Trop de demandes. Réessayez plus tard.");
            }
        }
        Duration[] attente = {null};
        demandesRecuperation.compute(cle, (k, existantes) -> {
            Deque<Instant> dates = existantes == null ? new ArrayDeque<>() : existantes;
            Instant limiteJour = maintenant.minus(JOUR);
            while (!dates.isEmpty() && !dates.peekFirst().isAfter(limiteJour)) {
                dates.pollFirst();
            }
            if (!dates.isEmpty()) {
                Instant derniereMinute = maintenant.minus(MINUTE);
                long parMinute = dates.stream().filter(date -> date.isAfter(derniereMinute)).count();
                long parHeure = dates.stream().filter(date -> date.isAfter(maintenant.minus(FENETRE))).count();
                if (parMinute >= MAX_DEMANDES_MINUTE) {
                    attente[0] = delai(dates, derniereMinute, MINUTE, maintenant);
                } else if (parHeure >= MAX_DEMANDES_HEURE) {
                    attente[0] = delai(dates, maintenant.minus(FENETRE), FENETRE, maintenant);
                } else if (dates.size() >= MAX_DEMANDES_JOUR) {
                    attente[0] = delai(dates, limiteJour, JOUR, maintenant);
                }
            }
            if (attente[0] == null) {
                dates.addLast(maintenant);
            }
            return dates;
        });
        if (attente[0] != null) {
            throw new TropDeTentativesException(attente[0], "Trop de demandes. Réessayez plus tard.");
        }
    }

    private static Duration delai(Deque<Instant> dates, Instant limite, Duration fenetre, Instant maintenant) {
        Instant premiere = dates.stream().filter(date -> date.isAfter(limite)).findFirst().orElse(maintenant);
        Duration attente = Duration.between(maintenant, premiere.plus(fenetre));
        return attente.isNegative() || attente.isZero() ? Duration.ofSeconds(1) : attente;
    }

    @Scheduled(fixedDelay = 600_000, initialDelay = 600_000)
    public void nettoyer() {
        Instant limite = horloge.instant().minus(FENETRE);
        demandes.keySet().forEach(cle -> demandes.computeIfPresent(cle,
                (k, dates) -> dates.isEmpty() || !dates.peekLast().isAfter(limite) ? null : dates));
        Instant limiteJour = horloge.instant().minus(JOUR);
        demandesRecuperation.keySet().forEach(cle -> demandesRecuperation.computeIfPresent(cle,
                (k, dates) -> dates.isEmpty() || !dates.peekLast().isAfter(limiteJour) ? null : dates));
    }
}
