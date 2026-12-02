package com.gestionsuivis.backend.entity;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;
import lombok.RequiredArgsConstructor;

/** Plans d'abonnement ; prix mensuel de référence en euros (identique au frontend, utils/currency.ts). */
@RequiredArgsConstructor
public enum Plan {

    STARTER("starter", 49),
    PRO("pro", 249),
    ENTERPRISE("enterprise", 990);

    private final String json;
    private final int prixMensuel;

    public int prixMensuel() {
        return prixMensuel;
    }

    @JsonValue
    public String json() {
        return json;
    }

    @JsonCreator
    public static Plan depuisJson(String valeur) {
        return ValeursJson.depuis(Plan.class, values(), Plan::json, valeur);
    }

    public static class Convertisseur extends ConvertisseurEnumPg<Plan> {
        public Convertisseur() {
            super(Plan.class, Plan::json);
        }
    }
}
