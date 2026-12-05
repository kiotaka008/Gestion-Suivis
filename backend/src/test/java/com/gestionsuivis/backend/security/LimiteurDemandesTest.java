package com.gestionsuivis.backend.security;

import com.gestionsuivis.backend.exception.TropDeTentativesException;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LimiteurDemandesTest {

    @Test
    void limiteUneDemandeParMinuteEtCinqParHeureParAdresse() {
        Horloge horloge = new Horloge();
        LimiteurDemandes limiteur = new LimiteurDemandes(horloge);
        limiteur.verifierRecuperation("a@exemple.com", "ip-1");

        assertThatThrownBy(() -> limiteur.verifierRecuperation("a@exemple.com", "ip-2"))
                .isInstanceOf(TropDeTentativesException.class);

        for (int i = 0; i < 4; i++) {
            horloge.avancer(Duration.ofMinutes(1).plusSeconds(1));
            limiteur.verifierRecuperation("a@exemple.com", "ip-" + (i + 3));
        }
        horloge.avancer(Duration.ofMinutes(1).plusSeconds(1));
        assertThatThrownBy(() -> limiteur.verifierRecuperation("a@exemple.com", "ip-final"))
                .isInstanceOf(TropDeTentativesException.class);
    }

    @Test
    void limiteDixDemandesParJourPourUneAdresse() {
        Horloge horloge = new Horloge();
        LimiteurDemandes limiteur = new LimiteurDemandes(horloge);
        for (int i = 0; i < 10; i++) {
            limiteur.verifierRecuperation("utilisateur-" + i + "@exemple.com", "ip-jour");
            horloge.avancer(Duration.ofHours(1).plusMinutes(1));
        }

        assertThatThrownBy(() -> limiteur.verifierRecuperation("autre@exemple.com", "ip-jour"))
                .isInstanceOf(TropDeTentativesException.class);
    }

    private static final class Horloge extends Clock {
        private Instant maintenant = Instant.parse("2026-12-03T10:00:00Z");

        void avancer(Duration duree) {
            maintenant = maintenant.plus(duree);
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return maintenant;
        }
    }
}
