package com.gestionsuivis.backend.service.compte;

import com.gestionsuivis.backend.controller.PreferencesController.Preferences;
import com.gestionsuivis.backend.entity.TypeNotification;
import com.gestionsuivis.backend.entity.Utilisateur;
import com.gestionsuivis.backend.exception.RessourceIntrouvableException;
import com.gestionsuivis.backend.repository.UtilisateurRepository;
import com.gestionsuivis.backend.security.UtilisateurCourant;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;

/** Préférences de notification, stockées sous forme de types refusés ({@code users.disabled_notifications}). */
@Service
@RequiredArgsConstructor
public class PreferencesService {

    private final UtilisateurRepository utilisateurs;
    private final UtilisateurCourant utilisateurCourant;

    @Transactional(readOnly = true)
    public Preferences lire() {
        return versDto(charger());
    }

    @Transactional
    public Preferences modifier(Preferences requete) {
        Utilisateur utilisateur = charger();
        Set<String> refuses = refuses(utilisateur);
        appliquer(refuses, TypeNotification.PROJET, requete.project());
        appliquer(refuses, TypeNotification.ACTIVITE, requete.activity());
        appliquer(refuses, TypeNotification.ECHEANCE, requete.deadline());
        utilisateur.setNotificationsDesactivees(String.join(",", refuses));
        return versDto(utilisateur);
    }

    public static boolean accepte(Utilisateur utilisateur, TypeNotification type) {
        return !refuses(utilisateur).contains(type.json());
    }

    private static void appliquer(Set<String> refuses, TypeNotification type, Boolean actif) {
        if (actif == null) {
            return;
        }
        if (actif) {
            refuses.remove(type.json());
        } else {
            refuses.add(type.json());
        }
    }

    private static Set<String> refuses(Utilisateur utilisateur) {
        String valeur = utilisateur.getNotificationsDesactivees();
        Set<String> refuses = new TreeSet<>();
        if (valeur != null && !valeur.isBlank()) {
            refuses.addAll(Arrays.asList(valeur.split(",")));
        }
        return refuses;
    }

    private static Preferences versDto(Utilisateur utilisateur) {
        return new Preferences(accepte(utilisateur, TypeNotification.PROJET),
                accepte(utilisateur, TypeNotification.ACTIVITE), accepte(utilisateur, TypeNotification.ECHEANCE));
    }

    private Utilisateur charger() {
        UUID id = utilisateurCourant.obtenir().id();
        return utilisateurs.findById(id).orElseThrow(() -> new RessourceIntrouvableException("Utilisateur", id));
    }
}
