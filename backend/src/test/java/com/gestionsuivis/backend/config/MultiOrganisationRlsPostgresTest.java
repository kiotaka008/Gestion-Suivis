package com.gestionsuivis.backend.config;

import com.gestionsuivis.backend.entity.Role;
import com.gestionsuivis.backend.security.ContexteOrganisation;
import com.gestionsuivis.backend.security.UtilisateurConnecte;
import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;

import javax.sql.DataSource;
import java.net.URI;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class MultiOrganisationRlsPostgresTest {

    private static final String BASE_TEST = "projectmanager_rls_test";
    private static final List<String> TABLES_RLS = List.of(
            "users", "projects", "project_members", "activities", "notifications",
            "audit_logs", "ai_conversations", "ai_messages", "ai_usage_events");
    private static final List<Role> ROLES_ORGANISATION = List.of(Role.ADMIN, Role.MANAGER, Role.EMPLOYE);

    @Test
    @EnabledIfEnvironmentVariable(named = "RLS_TEST_DB_URL", matches = ".+")
    void lesPolitiquesRlsIsolentLesOrganisationsEtLeContexteDuPool() {
        String url = System.getenv("RLS_TEST_DB_URL");
        verifierUrlLocaleDeTest(url);

        HikariConfig configuration = new HikariConfig();
        configuration.setJdbcUrl(url);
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
            verifierBaseEtRoleRls(source);

            Fixture fixture = Fixture.nouveau();
            try {
                creerFixture(source, fixture.organisationA());
                creerFixture(source, fixture.organisationB());

                Integer identifiantConnexion = null;
                for (Role role : ROLES_ORGANISATION) {
                    Utilisateur utilisateurA = fixture.organisationA().utilisateur(role);
                    int identifiantCourant = avecUtilisateur(source,
                            utilisateurConnecte(fixture.organisationA(), role), connexion -> {
                        assertThat(contexteCourant(connexion)).isEqualTo(fixture.organisationA().organisationId().toString());
                        assertThat(existe(connexion, "SELECT 1 FROM users WHERE id = ?", utilisateurA.id()))
                                .as("un %s voit son compte", role)
                                .isTrue();
                        assertThat(existe(connexion, "SELECT 1 FROM users WHERE id = ?",
                                fixture.organisationB().utilisateur(role).id()))
                                .as("un %s ne voit pas les utilisateurs de l'autre organisation", role)
                                .isFalse();
                        assertThat(existe(connexion, "SELECT 1 FROM projects WHERE id = ?", fixture.organisationA().projetId()))
                                .as("un %s voit le projet de son organisation", role)
                                .isTrue();
                        assertThat(existe(connexion, "SELECT 1 FROM projects WHERE id = ?", fixture.organisationB().projetId()))
                                .as("un %s ne voit pas le projet de l'autre organisation", role)
                                .isFalse();
                        assertThat(existe(connexion, "SELECT 1 FROM activities WHERE id = ?", fixture.organisationB().activiteId()))
                                .as("un %s ne voit pas les activités de l'autre organisation", role)
                                .isFalse();
                        return identifiantConnexion(connexion);
                    });
                    if (identifiantConnexion == null) {
                        identifiantConnexion = identifiantCourant;
                    }
                    assertThat(identifiantCourant).isEqualTo(identifiantConnexion);
                }

                UtilisateurConnecte adminA = utilisateurConnecte(fixture.organisationA(), Role.ADMIN);
                int identifiantAdminA = avecUtilisateur(source, adminA, connexion -> {
                    assertThat(executer(connexion, "UPDATE projects SET name = 'modification interdite' WHERE id = ?",
                            fixture.organisationB().projetId())).isZero();
                    assertThat(executer(connexion, "DELETE FROM projects WHERE id = ?",
                            fixture.organisationB().projetId())).isZero();
                    assertThat(executer(connexion, "UPDATE activities SET title = 'modification interdite' WHERE id = ?",
                            fixture.organisationB().activiteId())).isZero();
                    assertThat(executer(connexion, "DELETE FROM activities WHERE id = ?",
                            fixture.organisationB().activiteId())).isZero();
                    return identifiantConnexion(connexion);
                });
                assertThat(identifiantAdminA).isEqualTo(identifiantConnexion);

                UtilisateurConnecte managerB = utilisateurConnecte(fixture.organisationB(), Role.MANAGER);
                int identifiantManagerB = avecUtilisateur(source, managerB, connexion -> {
                    assertThat(existe(connexion, "SELECT 1 FROM projects WHERE id = ?", fixture.organisationB().projetId())).isTrue();
                    assertThat(existe(connexion, "SELECT 1 FROM activities WHERE id = ?", fixture.organisationB().activiteId())).isTrue();
                    return identifiantConnexion(connexion);
                });
                assertThat(identifiantManagerB).isEqualTo(identifiantConnexion);

                int identifiantSansUtilisateur = sansUtilisateur(source, connexion -> {
                    assertThat(contexteCourant(connexion)).isEmpty();
                    assertThat(existe(connexion, "SELECT 1 FROM projects WHERE id = ?", fixture.organisationA().projetId())).isFalse();
                    assertThat(existe(connexion, "SELECT 1 FROM projects WHERE id = ?", fixture.organisationB().projetId())).isFalse();
                    assertThat(existe(connexion, "SELECT 1 FROM activities WHERE id = ?", fixture.organisationB().activiteId())).isFalse();
                    assertThat(executer(connexion, "UPDATE projects SET name = 'sans contexte' WHERE id = ?",
                            fixture.organisationB().projetId())).isZero();
                    assertThat(executer(connexion, "DELETE FROM projects WHERE id = ?",
                            fixture.organisationB().projetId())).isZero();
                    insertionSansContexteRefusee(connexion, fixture.organisationB());
                    return identifiantConnexion(connexion);
                });
                assertThat(identifiantSansUtilisateur).isEqualTo(identifiantConnexion);
            } finally {
                SecurityContextHolder.clearContext();
                supprimerFixture(source, fixture.organisationA().organisationId(), fixture.organisationB().organisationId());
            }
        }
    }

    private static void verifierUrlLocaleDeTest(String url) {
        assertThat(url).startsWith("jdbc:");
        URI uri = URI.create(url.substring("jdbc:".length()));
        assertThat(uri.getScheme()).isEqualTo("postgresql");
        assertThat(uri.getHost()).isIn("localhost", "127.0.0.1", "::1");
        assertThat(uri.getUserInfo()).isNull();
        assertThat(uri.getPath()).isEqualTo("/" + BASE_TEST);
    }

    private static void verifierBaseEtRoleRls(DataSource source) {
        avecConnexion(source, connexion -> {
            String sql = """
                    SELECT current_database(), current_user, r.rolsuper, r.rolbypassrls,
                           EXISTS (
                               SELECT 1 FROM pg_class c
                               JOIN pg_namespace n ON n.oid = c.relnamespace
                               WHERE n.nspname = current_schema()
                                 AND c.relname IN ('users', 'projects', 'project_members', 'activities',
                                                   'notifications', 'audit_logs', 'ai_conversations',
                                                   'ai_messages', 'ai_usage_events')
                                 AND c.relowner = r.oid
                           ) AS owns_rls_table,
                           current_setting('row_security') AS row_security,
                           (SELECT count(*) FROM pg_class c
                            JOIN pg_namespace n ON n.oid = c.relnamespace
                            WHERE n.nspname = current_schema()
                              AND c.relname IN ('users', 'projects', 'project_members', 'activities',
                                                'notifications', 'audit_logs', 'ai_conversations',
                                                'ai_messages', 'ai_usage_events')
                              AND c.relrowsecurity) AS rls_tables,
                           (SELECT count(DISTINCT tablename) FROM pg_policies
                            WHERE schemaname = current_schema()
                              AND tablename IN ('users', 'projects', 'project_members', 'activities',
                                                'notifications', 'audit_logs', 'ai_conversations',
                                                'ai_messages', 'ai_usage_events')) AS rls_policies
                    FROM pg_roles r
                    WHERE r.rolname = current_user
                    """;
            try (Statement requete = connexion.createStatement();
                 ResultSet resultat = requete.executeQuery(sql)) {
                assertThat(resultat.next()).isTrue();
                assertThat(resultat.getString(1)).isEqualTo(BASE_TEST);
                assertThat(resultat.getString(2)).isEqualTo("projectmanager_rls_test_app");
                assertThat(resultat.getBoolean(3)).isFalse();
                assertThat(resultat.getBoolean(4)).isFalse();
                assertThat(resultat.getBoolean(5)).isFalse();
                assertThat(resultat.getString(6)).isEqualTo("on");
                assertThat(resultat.getInt(7)).isEqualTo(TABLES_RLS.size());
                assertThat(resultat.getInt(8)).isEqualTo(TABLES_RLS.size());
            }
            return null;
        });
    }

    private static void creerFixture(DataSource source, TenantFixture tenant) {
        avecConnexion(source, connexion -> {
            try (PreparedStatement requete = connexion.prepareStatement(
                    "INSERT INTO organizations (id, name, slug) VALUES (?, ?, ?)")) {
                requete.setObject(1, tenant.organisationId());
                requete.setString(2, "RLS test " + tenant.organisationId());
                requete.setString(3, "rls-test-" + tenant.organisationId());
                requete.executeUpdate();
            }
            return null;
        });

        avecOrganisation(source, tenant.organisationId(), connexion -> {
            for (Role role : ROLES_ORGANISATION) {
                UtilisateurConnecte utilisateur = utilisateurConnecte(tenant, role);
                try (PreparedStatement requete = connexion.prepareStatement("""
                        INSERT INTO users (id, organization_id, email, password_hash, name, role)
                        VALUES (?, ?, ?, 'not-a-login-credential', ?, ?::user_role)
                        """)) {
                    requete.setObject(1, utilisateur.id());
                    requete.setObject(2, tenant.organisationId());
                    requete.setString(3, "rls-" + role.json() + "-" + utilisateur.id() + "@test.invalid");
                    requete.setString(4, "RLS test " + role.json());
                    requete.setString(5, role.json());
                    requete.executeUpdate();
                }
            }

            try (PreparedStatement requete = connexion.prepareStatement("""
                    INSERT INTO projects (id, organization_id, name, owner_id)
                    VALUES (?, ?, ?, ?)
                    """)) {
                requete.setObject(1, tenant.projetId());
                requete.setObject(2, tenant.organisationId());
                requete.setString(3, "RLS test project");
                requete.setObject(4, tenant.utilisateur(Role.ADMIN).id());
                requete.executeUpdate();
            }

            try (PreparedStatement requete = connexion.prepareStatement("""
                    INSERT INTO activities (id, organization_id, project_id, title, assignee_id)
                    VALUES (?, ?, ?, ?, ?)
                    """)) {
                requete.setObject(1, tenant.activiteId());
                requete.setObject(2, tenant.organisationId());
                requete.setObject(3, tenant.projetId());
                requete.setString(4, "RLS test activity");
                requete.setObject(5, tenant.utilisateur(Role.EMPLOYE).id());
                requete.executeUpdate();
            }
            return null;
        });
    }

    private static void supprimerFixture(DataSource source, UUID organisationA, UUID organisationB) {
        avecOrganisation(source, null, connexion -> {
            try (PreparedStatement requete = connexion.prepareStatement(
                    "DELETE FROM organizations WHERE id IN (?, ?)")) {
                requete.setObject(1, organisationA);
                requete.setObject(2, organisationB);
                requete.executeUpdate();
            }
            return null;
        });
    }

    private static UtilisateurConnecte utilisateurConnecte(TenantFixture tenant, Role role) {
        Utilisateur utilisateur = tenant.utilisateur(role);
        return new UtilisateurConnecte(utilisateur.id(), "rls-test-" + role.json() + "@test.invalid",
                role, tenant.organisationId());
    }

    private static <T> T avecUtilisateur(DataSource source, UtilisateurConnecte utilisateur,
                                          SqlOperation<T> operation) {
        SecurityContext precedent = SecurityContextHolder.getContext();
        SecurityContext contexte = SecurityContextHolder.createEmptyContext();
        contexte.setAuthentication(new UsernamePasswordAuthenticationToken(
                utilisateur, null, List.of(new SimpleGrantedAuthority("ROLE_" + utilisateur.role().name()))));
        SecurityContextHolder.setContext(contexte);
        try {
            return avecConnexion(source, operation);
        } finally {
            SecurityContextHolder.setContext(precedent);
        }
    }

    private static <T> T sansUtilisateur(DataSource source, SqlOperation<T> operation) {
        SecurityContext precedent = SecurityContextHolder.getContext();
        SecurityContextHolder.clearContext();
        try {
            return avecConnexion(source, operation);
        } finally {
            SecurityContextHolder.setContext(precedent);
        }
    }

    private static <T> T avecOrganisation(DataSource source, UUID organisation, SqlOperation<T> operation) {
        return ContexteOrganisation.pendant(organisation, () -> avecConnexion(source, operation));
    }

    private static <T> T avecConnexion(DataSource source, SqlOperation<T> operation) {
        try (Connection connexion = source.getConnection()) {
            return operation.appliquer(connexion);
        } catch (SQLException e) {
            throw new IllegalStateException("Échec du scénario RLS PostgreSQL.", e);
        }
    }

    private static boolean existe(Connection connexion, String sql, UUID id) throws SQLException {
        try (PreparedStatement requete = connexion.prepareStatement(sql)) {
            requete.setObject(1, id);
            try (ResultSet resultat = requete.executeQuery()) {
                return resultat.next();
            }
        }
    }

    private static int executer(Connection connexion, String sql, UUID id) throws SQLException {
        try (PreparedStatement requete = connexion.prepareStatement(sql)) {
            requete.setObject(1, id);
            return requete.executeUpdate();
        }
    }

    private static void insertionSansContexteRefusee(Connection connexion, TenantFixture tenant) throws SQLException {
        try (PreparedStatement requete = connexion.prepareStatement("""
                INSERT INTO projects (id, organization_id, name, owner_id)
                VALUES (?, ?, 'RLS test insert without context', ?)
                """)) {
            requete.setObject(1, UUID.randomUUID());
            requete.setObject(2, tenant.organisationId());
            requete.setObject(3, tenant.utilisateur(Role.ADMIN).id());
            try {
                requete.executeUpdate();
                throw new AssertionError("Une insertion sans organisation doit être refusée par la politique RLS.");
            } catch (SQLException e) {
                assertThat(e.getSQLState()).isEqualTo("42501");
            }
        }
    }

    private static String contexteCourant(Connection connexion) throws SQLException {
        try (Statement requete = connexion.createStatement();
             ResultSet resultat = requete.executeQuery("SELECT current_setting('app.current_organization_id', true)")) {
            assertThat(resultat.next()).isTrue();
            return resultat.getString(1);
        }
    }

    private static int identifiantConnexion(Connection connexion) throws SQLException {
        try (Statement requete = connexion.createStatement();
             ResultSet resultat = requete.executeQuery("SELECT pg_backend_pid()")) {
            assertThat(resultat.next()).isTrue();
            return resultat.getInt(1);
        }
    }

    @FunctionalInterface
    private interface SqlOperation<T> {
        T appliquer(Connection connexion) throws SQLException;
    }

    private record Utilisateur(UUID id) {
    }

    private record TenantFixture(UUID organisationId, UUID adminId, UUID managerId, UUID membreId,
                                 UUID projetId, UUID activiteId) {
        private Utilisateur utilisateur(Role role) {
            return switch (role) {
                case ADMIN -> new Utilisateur(adminId);
                case MANAGER -> new Utilisateur(managerId);
                case EMPLOYE -> new Utilisateur(membreId);
                case SUPER_ADMIN -> throw new IllegalArgumentException("Le super_admin n'est pas un rôle d'organisation.");
            };
        }
    }

    private record Fixture(TenantFixture organisationA, TenantFixture organisationB) {
        private static Fixture nouveau() {
            return new Fixture(nouveauTenant(), nouveauTenant());
        }

        private static TenantFixture nouveauTenant() {
            return new TenantFixture(UUID.randomUUID(), UUID.randomUUID(), UUID.randomUUID(), UUID.randomUUID(),
                    UUID.randomUUID(), UUID.randomUUID());
        }
    }
}
