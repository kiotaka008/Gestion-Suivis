package com.gestionsuivis.backend.controller;

import com.gestionsuivis.backend.dto.organisation.OrganisationDto;
import com.gestionsuivis.backend.dto.plateforme.PlateformeDto;
import com.gestionsuivis.backend.service.plateforme.PlateformeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/** Console éditeur : organisations, abonnements, équipe et paramètres de la plateforme. */
@RestController
@RequestMapping("/api/platform")
@PreAuthorize("hasRole('SUPER_ADMIN')")
@RequiredArgsConstructor
public class PlateformeController {

    private final PlateformeService service;

    @GetMapping("/stats")
    public PlateformeDto.Statistiques statistiques() {
        return service.statistiques();
    }

    @GetMapping("/organizations")
    public List<OrganisationDto.Reponse> organisations() {
        return service.organisations();
    }

    @PostMapping("/organizations")
    public ResponseEntity<OrganisationDto.Reponse> creer(@Valid @RequestBody OrganisationDto.Creer requete) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.creerOrganisation(requete));
    }

    @PatchMapping("/organizations/{id}")
    public OrganisationDto.Reponse modifier(@PathVariable UUID id,
                                            @Valid @RequestBody OrganisationDto.ModifierParEditeur requete) {
        return service.modifierOrganisation(id, requete);
    }

    @DeleteMapping("/organizations/{id}")
    public ResponseEntity<Void> supprimer(@PathVariable UUID id) {
        service.supprimerOrganisation(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/invoices")
    public List<OrganisationDto.FactureReponse> factures() {
        return service.factures();
    }

    @PatchMapping("/invoices/{id}")
    public OrganisationDto.FactureReponse modifierFacture(@PathVariable UUID id,
                                                          @Valid @RequestBody PlateformeDto.ModifierFacture requete) {
        return service.modifierFacture(id, requete.status());
    }

    @GetMapping("/team")
    public List<PlateformeDto.Membre> equipe() {
        return service.equipe();
    }

    @PostMapping("/team")
    public ResponseEntity<PlateformeDto.Membre> inviter(@Valid @RequestBody PlateformeDto.Inviter requete) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.inviter(requete));
    }

    @PostMapping("/team/{id}/activate")
    public PlateformeDto.Membre activer(@PathVariable UUID id) {
        return service.changerActivation(id, true);
    }

    @PostMapping("/team/{id}/deactivate")
    public PlateformeDto.Membre desactiver(@PathVariable UUID id) {
        return service.changerActivation(id, false);
    }

    @GetMapping("/settings")
    public PlateformeDto.Parametres parametres() {
        return service.lireParametres();
    }

    @PatchMapping("/settings")
    public PlateformeDto.Parametres modifierParametres(@Valid @RequestBody PlateformeDto.Parametres requete) {
        return service.modifierParametres(requete);
    }
}
