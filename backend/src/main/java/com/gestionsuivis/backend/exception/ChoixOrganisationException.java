package com.gestionsuivis.backend.exception;

import java.util.List;

/**
 * Connexion : le mot de passe est valide dans plusieurs organisations (HTTP 422 sur le champ
 * {@code organization}). La liste des organisations concernées accompagne l'erreur pour que
 * l'utilisateur la choisisse dans une liste. Elle n'est donnée qu'après vérification du mot de
 * passe : elle ne révèle rien à une personne qui ne connaît pas les identifiants.
 */
public class ChoixOrganisationException extends RequeteInvalideException {

    /** Organisation proposée : identifiant lisible (slug) et nom affiché. */
    public record OrganisationProposee(String slug, String name) {
    }

    private final transient List<OrganisationProposee> organisations;

    public ChoixOrganisationException(List<OrganisationProposee> organisations) {
        super("organization", "Ce compte existe dans plusieurs organisations : précisez l'organisation.");
        this.organisations = List.copyOf(organisations);
    }

    public List<OrganisationProposee> getOrganisations() {
        return organisations;
    }
}
