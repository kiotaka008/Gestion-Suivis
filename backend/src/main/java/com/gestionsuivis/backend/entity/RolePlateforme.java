package com.gestionsuivis.backend.entity;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;
import lombok.RequiredArgsConstructor;

/** Rôle d'un membre de l'équipe éditeur (les comptes ont tous le rôle super_admin). */
@RequiredArgsConstructor
public enum RolePlateforme {

    SUPER_ADMIN("super_admin"),
    SUPPORT("support"),
    FINANCE("finance");

    private final String json;

    @JsonValue
    public String json() {
        return json;
    }

    @JsonCreator
    public static RolePlateforme depuisJson(String valeur) {
        return ValeursJson.depuis(RolePlateforme.class, values(), RolePlateforme::json, valeur);
    }

    public static class Convertisseur extends ConvertisseurEnumPg<RolePlateforme> {
        public Convertisseur() {
            super(RolePlateforme.class, RolePlateforme::json);
        }
    }
}
