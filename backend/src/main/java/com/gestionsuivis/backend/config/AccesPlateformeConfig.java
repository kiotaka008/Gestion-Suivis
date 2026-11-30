package com.gestionsuivis.backend.config;

import com.gestionsuivis.backend.entity.ParametresPlateforme;
import com.gestionsuivis.backend.entity.StatutOrganisation;
import com.gestionsuivis.backend.exception.AccesInterditException;
import com.gestionsuivis.backend.exception.ServiceIndisponibleException;
import com.gestionsuivis.backend.repository.OrganisationRepository;
import com.gestionsuivis.backend.repository.ParametresPlateformeRepository;
import com.gestionsuivis.backend.security.UtilisateurConnecte;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Règles de la plateforme appliquées à chaque requête authentifiée d'un client : mode maintenance
 * (503), organisation suspendue (403), assistant IA désactivé (403). {@code /api/auth} reste
 * accessible (profil, déconnexion) et l'équipe éditeur n'est pas concernée.
 */
@Configuration
@RequiredArgsConstructor
public class AccesPlateformeConfig implements WebMvcConfigurer {

    private final ObjectProvider<ParametresPlateformeRepository> parametres;
    private final ObjectProvider<OrganisationRepository> organisations;

    @Override
    public void addInterceptors(InterceptorRegistry registre) {
        registre.addInterceptor(new Intercepteur()).addPathPatterns("/api/**").excludePathPatterns("/api/auth/**");
    }

    private class Intercepteur implements HandlerInterceptor {
        @Override
        public boolean preHandle(HttpServletRequest requete, HttpServletResponse reponse, Object gestionnaire) {
            Authentication a = SecurityContextHolder.getContext().getAuthentication();
            if (a == null || !(a.getPrincipal() instanceof UtilisateurConnecte u) || u.estSuperAdmin()) {
                return true;
            }
            OrganisationRepository depot = organisations.getIfAvailable();
            if (depot != null && depot.existsByIdAndStatut(u.organisationId(), StatutOrganisation.SUSPENDUE)) {
                throw new AccesInterditException("Votre organisation est suspendue. Contactez le support.");
            }
            ParametresPlateformeRepository reglages = parametres.getIfAvailable();
            ParametresPlateforme p = reglages == null ? null
                    : reglages.findById(ParametresPlateforme.ID).orElse(null);
            if (p != null && p.isMaintenance()) {
                throw new ServiceIndisponibleException("La plateforme est en maintenance. Réessayez plus tard.");
            }
            if (p != null && !p.isAssistantIa() && requete.getRequestURI().startsWith("/api/ai/")) {
                throw new AccesInterditException("L'assistant IA est désactivé sur la plateforme.");
            }
            return true;
        }
    }
}
