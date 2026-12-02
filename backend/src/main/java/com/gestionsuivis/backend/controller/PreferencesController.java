package com.gestionsuivis.backend.controller;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.gestionsuivis.backend.service.compte.PreferencesService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Notifications que l'utilisateur connecté souhaite recevoir. */
@RestController
@RequestMapping("/api/users/me/notification-preferences")
@RequiredArgsConstructor
public class PreferencesController {

    private final PreferencesService service;

    /** Champ absent : inchangé. */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Preferences(Boolean project, Boolean activity, Boolean deadline) {
    }

    @GetMapping
    public Preferences lire() {
        return service.lire();
    }

    @PatchMapping
    public Preferences modifier(@RequestBody Preferences requete) {
        return service.modifier(requete);
    }
}
