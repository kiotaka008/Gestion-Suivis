package com.gestionsuivis.backend.entity;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;
import lombok.RequiredArgsConstructor;

/** Statut d'une facture. */
@RequiredArgsConstructor
public enum StatutFacture {

    EN_ATTENTE("pending"),
    PAYEE("paid"),
    ECHOUEE("failed");

    private final String json;

    @JsonValue
    public String json() {
        return json;
    }

    @JsonCreator
    public static StatutFacture depuisJson(String valeur) {
        return ValeursJson.depuis(StatutFacture.class, values(), StatutFacture::json, valeur);
    }

    public static class Convertisseur extends ConvertisseurEnumPg<StatutFacture> {
        public Convertisseur() {
            super(StatutFacture.class, StatutFacture::json);
        }
    }
}
