package com.gestionsuivis.backend.config;

import com.gestionsuivis.backend.security.ContexteOrganisation;
import org.mockito.ArgumentCaptor;
import org.junit.jupiter.api.Test;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class MultiOrganisationConfigTest {

    @Test
    void chaqueEmpruntRemplaceLeContexteReseauDeLaConnexionPool() throws Exception {
        DataSource pool = mock(DataSource.class);
        Connection connexionReutilisee = mock(Connection.class);
        PreparedStatement requete = mock(PreparedStatement.class);
        when(pool.getConnection()).thenReturn(connexionReutilisee);
        when(connexionReutilisee.prepareStatement(MultiOrganisationConfig.SQL_CONTEXTE)).thenReturn(requete);

        DataSource source = new MultiOrganisationConfig.DataSourceContexteRls(pool);
        UUID premiereOrganisation = UUID.randomUUID();
        UUID secondeOrganisation = UUID.randomUUID();

        emprunterPuisFermer(source, premiereOrganisation);
        emprunterPuisFermer(source, secondeOrganisation);
        emprunterPuisFermer(source, null);

        ArgumentCaptor<String> valeurs = ArgumentCaptor.forClass(String.class);
        verify(requete, times(3)).setString(eq(1), valeurs.capture());
        assertThat(valeurs.getAllValues()).containsExactly(
                premiereOrganisation.toString(),
                secondeOrganisation.toString(),
                "");
        verify(requete, times(3)).execute();
    }

    private static void emprunterPuisFermer(DataSource source, UUID organisation) throws Exception {
        ContexteOrganisation.pendant(organisation, () -> {
            try (Connection ignored = source.getConnection()) {
                return null;
            } catch (SQLException e) {
                throw new IllegalStateException(e);
            }
        });
    }
}
