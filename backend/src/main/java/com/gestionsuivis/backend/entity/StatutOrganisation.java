package com.gestionsuivis.backend.entity;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;
import lombok.RequiredArgsConstructor;

/** Statut d'une organisation cliente. */
@RequiredArgsConstructor
public enum StatutOrganisation {

    ACTIVE("active"),
    ESSAI("trial"),
    SUSPENDUE("suspended");

    private final String json;

    @JsonValue
    public String json() {
        return json;
    }

    @JsonCreator
    public static StatutOrganisation depuisJson(String valeur) {
        return ValeursJson.depuis(StatutOrganisation.class, values(), StatutOrganisation::json, valeur);
    }

    public static class Convertisseur extends ConvertisseurEnumPg<StatutOrganisation> {
        public Convertisseur() {
            super(StatutOrganisation.class, StatutOrganisation::json);
        }
    }
}
