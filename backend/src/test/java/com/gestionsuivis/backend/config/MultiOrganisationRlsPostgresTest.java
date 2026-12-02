package com.gestionsuivis.backend.config;

import com.gestionsuivis.backend.security.ContexteOrganisation;
import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class MultiOrganisationRlsPostgresTest {

    @Test
    @EnabledIfEnvironmentVariable(named = "RLS_TEST_DB_URL", matches = ".+")
    void connexionPooleeEstReinitialiseePourChaqueOrganisation() {
        HikariConfig configuration = new HikariConfig();
        configuration.setJdbcUrl(System.getenv("RLS_TEST_DB_URL"));
        configuration.setMaximumPoolSize(1);
        configuration.setMinimumIdle(1);
        configuration.setInitializationFailTimeout(5000);

        String utilisateur = System.getenv("RLS_TEST_DB_USERNAME");
        if (utilisateur != null && !utilisateur.isBlank()) {
            configuration.setUsername(utilisateur);
        }
        String motDePasse = System.getenv("RLS_TEST_DB_PASSWORD");
        if (motDePasse != null) {
            configuration.setPassword(motDePasse);
        }

        try (HikariDataSource pool = new HikariDataSource(configuration)) {
            DataSource source = new MultiOrganisationConfig.DataSourceContexteRls(pool);
            UUID premiereOrganisation = UUID.randomUUID();
            UUID secondeOrganisation = UUID.randomUUID();

            Contexte premier = lire(source, premiereOrganisation);
            Contexte second = lire(source, secondeOrganisation);
            Contexte sansOrganisation = lire(source, null);

            assertThat(second.identifiantConnexion()).isEqualTo(premier.identifiantConnexion());
            assertThat(sansOrganisation.identifiantConnexion()).isEqualTo(premier.identifiantConnexion());
            assertThat(premier.organisation()).isEqualTo(premiereOrganisation.toString());
            assertThat(second.organisation()).isEqualTo(secondeOrganisation.toString());
            assertThat(sansOrganisation.organisation()).isEmpty();
        }
    }

    private static Contexte lire(DataSource source, UUID organisation) {
        return ContexteOrganisation.pendant(organisation, () -> {
            try (Connection connexion = source.getConnection();
                 Statement requete = connexion.createStatement();
                 ResultSet resultat = requete.executeQuery(
                         "select current_setting('app.current_organization_id', true), pg_backend_pid()")) {
                if (!resultat.next()) {
                    throw new IllegalStateException("PostgreSQL n'a renvoyé aucun contexte RLS.");
                }
                return new Contexte(resultat.getString(1), resultat.getInt(2));
            } catch (SQLException e) {
                throw new IllegalStateException("Impossible de vérifier le contexte RLS PostgreSQL.", e);
            }
        });
    }

    private record Contexte(String organisation, int identifiantConnexion) {
    }
}
