package com.gestionsuivis.backend.controller;

import com.gestionsuivis.backend.dto.organisation.OrganisationDto;
import com.gestionsuivis.backend.service.plateforme.OrganisationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Organisation de l'administrateur connecté : profil, abonnement, factures. */
@RestController
@RequestMapping("/api/organization")
@RequiredArgsConstructor
public class OrganisationController {

    private final OrganisationService service;

    @GetMapping
    public OrganisationDto.Reponse obtenir() {
        return service.laMienne();
    }

    @PatchMapping
    public OrganisationDto.Reponse modifier(@Valid @RequestBody OrganisationDto.Modifier requete) {
        return service.modifier(requete);
    }

    @PostMapping("/plan")
    public OrganisationDto.Reponse demanderPlan(@Valid @RequestBody OrganisationDto.DemanderPlan requete) {
        return service.demanderPlan(requete.plan());
    }

    @GetMapping("/invoices")
    public List<OrganisationDto.FactureReponse> factures() {
        return service.mesFactures();
    }

    @PostMapping("/delete")
    public ResponseEntity<Void> supprimer(@Valid @RequestBody OrganisationDto.Supprimer requete) {
        service.supprimerLaMienne(requete.password());
        return ResponseEntity.noContent().build();
    }
}
