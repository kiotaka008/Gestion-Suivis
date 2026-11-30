package com.gestionsuivis.backend.service.plateforme;

import com.gestionsuivis.backend.config.ExecuteurOrganisation;
import com.gestionsuivis.backend.dto.organisation.OrganisationDto;
import com.gestionsuivis.backend.dto.plateforme.PlateformeDto;
import com.gestionsuivis.backend.entity.Facture;
import com.gestionsuivis.backend.entity.Organisation;
import com.gestionsuivis.backend.entity.ParametresPlateforme;
import com.gestionsuivis.backend.entity.Plan;
import com.gestionsuivis.backend.entity.Role;
import com.gestionsuivis.backend.entity.RolePlateforme;
import com.gestionsuivis.backend.entity.StatutFacture;
import com.gestionsuivis.backend.entity.StatutOrganisation;
import com.gestionsuivis.backend.entity.Utilisateur;
import com.gestionsuivis.backend.exception.AccesInterditException;
import com.gestionsuivis.backend.exception.ConflitMetierException;
import com.gestionsuivis.backend.exception.RessourceIntrouvableException;
import com.gestionsuivis.backend.repository.FactureRepository;
import com.gestionsuivis.backend.repository.OrganisationRepository;
import com.gestionsuivis.backend.repository.ParametresPlateformeRepository;
import com.gestionsuivis.backend.repository.UtilisateurRepository;
import com.gestionsuivis.backend.security.UtilisateurConnecte;
import com.gestionsuivis.backend.security.UtilisateurCourant;
import com.gestionsuivis.backend.service.AuditService;
import com.gestionsuivis.backend.service.compte.ReinitialisationService;
import com.gestionsuivis.backend.service.rapport.Graphiques;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Console éditeur. Accès réservé aux comptes {@code super_admin} de l'organisation éditeur :
 * <ul>
 *   <li>toute l'équipe : consultation ;</li>
 *   <li>{@code finance} et {@code super_admin} : factures ;</li>
 *   <li>{@code super_admin} : organisations, équipe, paramètres.</li>
 * </ul>
 * La console ne lit que des totaux et le contact de chaque organisation, jamais ses projets.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PlateformeService {

    private static final int MOIS_REVENU = 12;
    private static final int JOURS_PAIEMENT = 14;
    private static final int JOURS_ALERTE_ESSAI = 10;

    private final OrganisationService organisationService;
    private final OrganisationRepository organisations;
    private final UtilisateurRepository utilisateurs;
    private final FactureRepository factures;
    private final ParametresPlateformeRepository parametres;
    private final ReinitialisationService invitations;
    private final ExecuteurOrganisation executeur;
    private final UtilisateurCourant utilisateurCourant;
    private final AuditService audit;
    private final PasswordEncoder encodeur;
    private final Clock horloge;

    // ---------------------------------------------------------------- tableau de bord

    public PlateformeDto.Statistiques statistiques() {
        verifier(Set.of(RolePlateforme.values()));
        List<OrganisationDto.Reponse> clients = listerClients();
        Map<UUID, String> noms = clients.stream()
                .collect(Collectors.toMap(OrganisationDto.Reponse::id, OrganisationDto.Reponse::name));
        List<Facture> toutes = factures.findAllByOrderByEmiseLeDesc();
        int mrr = clients.stream().mapToInt(OrganisationDto.Reponse::mrr).sum();
        YearMonth mois = YearMonth.now(horloge);
        ZoneId zone = horloge.getZone();
        return new PlateformeDto.Statistiques(clients.size(), compter(clients, StatutOrganisation.ACTIVE),
                compter(clients, StatutOrganisation.ESSAI), compter(clients, StatutOrganisation.SUSPENDUE),
                clients.stream().mapToLong(OrganisationDto.Reponse::seatsUsed).sum(), mrr,
                somme(toutes, f -> f.getStatut() == StatutFacture.PAYEE && f.getPayeeLe() != null
                        && YearMonth.from(f.getPayeeLe().atZone(zone)).equals(mois)),
                somme(toutes, f -> f.getStatut() != StatutFacture.PAYEE),
                revenu(toutes, mois), repartition(clients, mrr),
                clients.stream().limit(5).toList(), alertes(clients, toutes, noms), evenements(clients, toutes, noms));
    }

    private PlateformeDto.Serie revenu(List<Facture> toutes, YearMonth mois) {
        List<YearMonth> periodes = Graphiques.derniersMois(mois.atDay(1), MOIS_REVENU);
        return new PlateformeDto.Serie(periodes.stream().map(Graphiques::libelleMois).toList(),
                periodes.stream().map(m -> somme(toutes, f -> YearMonth.from(f.getPeriode()).equals(m))).toList());
    }

    private static List<PlateformeDto.RepartitionPlan> repartition(List<OrganisationDto.Reponse> clients, int mrr) {
        List<PlateformeDto.RepartitionPlan> plans = new ArrayList<>();
        for (Plan plan : Plan.values()) {
            List<OrganisationDto.Reponse> duPlan = clients.stream().filter(c -> c.plan() == plan).toList();
            int revenu = duPlan.stream().mapToInt(OrganisationDto.Reponse::mrr).sum();
            plans.add(new PlateformeDto.RepartitionPlan(plan, duPlan.size(), revenu,
                    mrr == 0 ? 0 : Math.round(revenu * 100f / mrr)));
        }
        return plans;
    }

    private List<PlateformeDto.Alerte> alertes(List<OrganisationDto.Reponse> clients, List<Facture> toutes,
                                               Map<UUID, String> noms) {
        List<PlateformeDto.Alerte> alertes = new ArrayList<>();
        Instant maintenant = horloge.instant();
        LocalDate aujourdHui = LocalDate.now(horloge);
        for (Facture f : toutes) {
            boolean enRetard = f.getStatut() == StatutFacture.EN_ATTENTE && f.getEcheance().isBefore(maintenant);
            if (f.getStatut() == StatutFacture.ECHOUEE || enRetard) {
                alertes.add(new PlateformeDto.Alerte("facture-" + f.getId(), "warning", "Facture impayée",
                        noms.getOrDefault(f.getOrganisationId(), "—") + " : facture " + f.getNumero() + "."));
            }
        }
        for (OrganisationDto.Reponse c : clients) {
            if (c.requestedPlan() != null) {
                alertes.add(new PlateformeDto.Alerte("plan-" + c.id(), "info", "Changement de plan demandé",
                        c.name() + " demande le plan " + c.requestedPlan().json() + "."));
            }
            if (c.status() == StatutOrganisation.SUSPENDUE) {
                alertes.add(new PlateformeDto.Alerte("susp-" + c.id(), "danger", "Organisation suspendue",
                        c.name() + " n'a plus accès à la plateforme."));
            }
            if (c.status() == StatutOrganisation.ESSAI && c.renewalDate() != null
                    && !c.renewalDate().isAfter(aujourdHui.plusDays(JOURS_ALERTE_ESSAI))) {
                alertes.add(new PlateformeDto.Alerte("essai-" + c.id(), "info", "Fin d'essai",
                        c.name() + " : essai jusqu'au " + c.renewalDate() + "."));
            }
        }
        return alertes.stream().limit(10).toList();
    }

    private static List<PlateformeDto.Evenement> evenements(List<OrganisationDto.Reponse> clients,
                                                            List<Facture> toutes, Map<UUID, String> noms) {
        List<PlateformeDto.Evenement> liste = new ArrayList<>();
        clients.forEach(c -> liste.add(new PlateformeDto.Evenement("org-" + c.id(), "Nouvelle organisation",
                c.name() + " a rejoint la plateforme.", c.createdAt())));
        toutes.forEach(f -> {
            boolean payee = f.getStatut() == StatutFacture.PAYEE && f.getPayeeLe() != null;
            liste.add(new PlateformeDto.Evenement("facture-" + f.getId(), payee ? "Facture réglée" : "Facture émise",
                    noms.getOrDefault(f.getOrganisationId(), "—") + " · " + f.getNumero(),
                    payee ? f.getPayeeLe() : f.getEmiseLe()));
        });
        return liste.stream()
                .sorted(Comparator.comparing(PlateformeDto.Evenement::at, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(6).toList();
    }

    // ---------------------------------------------------------------- organisations

    public List<OrganisationDto.Reponse> organisations() {
        verifier(Set.of(RolePlateforme.values()));
        return listerClients();
    }

    public OrganisationDto.Reponse creerOrganisation(OrganisationDto.Creer requete) {
        UtilisateurConnecte u = verifier(Set.of(RolePlateforme.SUPER_ADMIN));
        String nomAdmin = requete.ownerName() == null || requete.ownerName().isBlank()
                ? "Administrateur" : requete.ownerName();
        OrganisationService.Creation creation = organisationService.creer(requete.name(), requete.country(),
                requete.plan() == null ? Plan.PRO : requete.plan(),
                requete.seats() == null ? OrganisationService.SIEGES_ESSAI : requete.seats(),
                nomAdmin, requete.ownerEmail(), motDePasseInconnu());
        invitations.inviter(creation.administrateur(), creation.organisation().getNom());
        audit.journaliser(u.id(), "created", "organization", creation.organisation().getId());
        return organisationService.versDto(creation.organisation());
    }

    public OrganisationDto.Reponse modifierOrganisation(UUID id, OrganisationDto.ModifierParEditeur requete) {
        UtilisateurConnecte u = verifier(Set.of(RolePlateforme.SUPER_ADMIN));
        Organisation modifiee = executeur.ecrire(id, () -> {
            Organisation o = chargerClient(id);
            if (requete.plan() != null) {
                o.setPlan(requete.plan());
                o.setPlanDemande(null);
            }
            if (requete.seats() != null) {
                long utilises = utilisateurs.countByActifTrue();
                if (requete.seats() < utilises) {
                    throw new ConflitMetierException("Cette organisation a déjà " + utilises + " comptes actifs.");
                }
                o.setSieges(requete.seats());
            }
            if (requete.status() != null && requete.status() != o.getStatut()) {
                if (requete.status() == StatutOrganisation.ACTIVE) {
                    o.setDateRenouvellement(YearMonth.now(horloge).plusMonths(1).atDay(1));
                }
                o.setStatut(requete.status());
            }
            return o;
        });
        audit.journaliser(u.id(), "updated", "organization", id);
        return organisationService.versDto(modifiee);
    }

    public void supprimerOrganisation(UUID id) {
        UtilisateurConnecte u = verifier(Set.of(RolePlateforme.SUPER_ADMIN));
        organisationService.supprimer(id);
        audit.journaliser(u.id(), "deleted", "organization", id);
    }

    // ---------------------------------------------------------------- factures

    public List<OrganisationDto.FactureReponse> factures() {
        verifier(Set.of(RolePlateforme.values()));
        Map<UUID, String> noms = organisations.findAll().stream()
                .collect(Collectors.toMap(Organisation::getId, Organisation::getNom));
        return factures.findAllByOrderByEmiseLeDesc().stream()
                .map(f -> OrganisationService.versDto(f, noms.getOrDefault(f.getOrganisationId(), "—"))).toList();
    }

    public OrganisationDto.FactureReponse modifierFacture(UUID id, StatutFacture statut) {
        UtilisateurConnecte u = verifier(Set.of(RolePlateforme.SUPER_ADMIN, RolePlateforme.FINANCE));
        Facture facture = factures.findById(id)
                .orElseThrow(() -> new RessourceIntrouvableException("Facture introuvable."));
        facture.setStatut(statut);
        facture.setPayeeLe(statut == StatutFacture.PAYEE ? horloge.instant() : null);
        factures.save(facture);
        audit.journaliser(u.id(), "updated", "invoice", id);
        return OrganisationService.versDto(facture, organisations.findById(facture.getOrganisationId())
                .map(Organisation::getNom).orElse("—"));
    }

    /** Factures du mois des organisations actives, le 1er à 6 h. Une seule par organisation et par mois. */
    @Scheduled(cron = "${FACTURATION_CRON:0 0 6 1 * *}")
    public void facturerLeMois() {
        LocalDate periode = YearMonth.now(horloge).atDay(1);
        for (Organisation o : organisations.findAll()) {
            if (o.isPlateforme() || o.getStatut() != StatutOrganisation.ACTIVE) {
                continue;
            }
            try {
                executeur.ecrire(o.getId(), () -> facturer(o.getId(), periode));
            } catch (RuntimeException e) {
                log.error("Facturation impossible pour l'organisation {}", o.getId(), e);
            }
        }
    }

    private void facturer(UUID organisationId, LocalDate periode) {
        Organisation o = chargerClient(organisationId);
        if (factures.existsByOrganisationIdAndPeriode(organisationId, periode)) {
            return;
        }
        Instant maintenant = horloge.instant();
        Facture facture = new Facture();
        facture.setNumero(String.format(Locale.ROOT, "INV-%d-%05d", periode.getYear(), factures.numeroSuivant()));
        facture.setOrganisationId(organisationId);
        facture.setPlan(o.getPlan());
        facture.setMontant(o.getPlan().prixMensuel());
        facture.setPeriode(periode);
        facture.setEmiseLe(maintenant);
        facture.setEcheance(maintenant.plus(java.time.Duration.ofDays(JOURS_PAIEMENT)));
        factures.save(facture);
        o.setDateRenouvellement(periode.plusMonths(1));
    }

    // ---------------------------------------------------------------- équipe éditeur

    public List<PlateformeDto.Membre> equipe() {
        UtilisateurConnecte u = verifier(Set.of(RolePlateforme.values()));
        return executeur.lire(u.organisationId(), () -> utilisateurs.findAll().stream()
                .sorted(Comparator.comparing(Utilisateur::getNom, String.CASE_INSENSITIVE_ORDER))
                .map(PlateformeService::versDto).toList());
    }

    public PlateformeDto.Membre inviter(PlateformeDto.Inviter requete) {
        UtilisateurConnecte u = verifier(Set.of(RolePlateforme.SUPER_ADMIN));
        Utilisateur cree = executeur.ecrire(u.organisationId(), () -> {
            String email = requete.email().trim().toLowerCase(Locale.ROOT);
            if (utilisateurs.existsByEmailIgnoreCase(email)) {
                throw new ConflitMetierException("Cet email est déjà utilisé.");
            }
            Utilisateur membre = new Utilisateur();
            membre.setNom(requete.name().trim());
            membre.setEmail(email);
            membre.setRole(Role.SUPER_ADMIN);
            membre.setRolePlateforme(requete.role());
            membre.setActif(true);
            membre.setMotDePasseHash(motDePasseInconnu());
            return utilisateurs.saveAndFlush(membre);
        });
        invitations.inviter(cree, organisationService.parametres().getNom());
        audit.journaliser(u.id(), "created", AuditService.UTILISATEUR, cree.getId());
        return versDto(cree);
    }

    public PlateformeDto.Membre changerActivation(UUID id, boolean actif) {
        UtilisateurConnecte u = verifier(Set.of(RolePlateforme.SUPER_ADMIN));
        if (!actif && u.id().equals(id)) {
            throw new ConflitMetierException("Vous ne pouvez pas désactiver votre propre compte.");
        }
        Utilisateur membre = executeur.ecrire(u.organisationId(), () -> {
            Utilisateur m = utilisateurs.findById(id)
                    .orElseThrow(() -> new RessourceIntrouvableException("Membre introuvable."));
            m.setActif(actif);
            return m;
        });
        audit.journaliser(u.id(), actif ? "activated" : "deactivated", AuditService.UTILISATEUR, id);
        return versDto(membre);
    }

    // ---------------------------------------------------------------- paramètres

    public PlateformeDto.Parametres lireParametres() {
        verifier(Set.of(RolePlateforme.values()));
        return versDto(organisationService.parametres());
    }

    public PlateformeDto.Parametres modifierParametres(PlateformeDto.Parametres requete) {
        UtilisateurConnecte u = verifier(Set.of(RolePlateforme.SUPER_ADMIN));
        ParametresPlateforme p = organisationService.parametres();
        si(requete.name(), v -> p.setNom(v.trim()));
        si(requete.domain(), v -> p.setDomaine(v.trim()));
        si(requete.supportEmail(), v -> p.setEmailSupport(v.trim()));
        si(requete.trialDays(), p::setJoursEssai);
        si(requete.currency(), p::setDevise);
        si(requete.selfSignup(), p::setInscriptionEntreprise);
        si(requete.aiAssistant(), p::setAssistantIa);
        si(requete.maintenance(), p::setMaintenance);
        parametres.save(p);
        audit.journaliser(u.id(), "updated", "platform_settings", null);
        return versDto(p);
    }

    // ---------------------------------------------------------------- utilitaires

    private UtilisateurConnecte verifier(Set<RolePlateforme> autorises) {
        UtilisateurConnecte u = utilisateurCourant.obtenir();
        if (!u.estSuperAdmin()) {
            throw new AccesInterditException("Cette page est réservée à l'équipe éditeur.");
        }
        RolePlateforme role = executeur.lire(u.organisationId(), () -> utilisateurs.findById(u.id()))
                .map(Utilisateur::getRolePlateforme).orElse(null);
        boolean plateforme = organisations.findById(u.organisationId()).map(Organisation::isPlateforme).orElse(false);
        if (!plateforme || role == null || !autorises.contains(role)) {
            throw new AccesInterditException("Votre rôle dans l'équipe éditeur ne permet pas cette action.");
        }
        return u;
    }

    private Organisation chargerClient(UUID id) {
        Organisation o = organisationService.charger(id);
        if (o.isPlateforme()) {
            throw new AccesInterditException("L'organisation de l'éditeur ne se gère pas comme un client.");
        }
        return o;
    }

    private List<OrganisationDto.Reponse> listerClients() {
        return organisations.findAll().stream().filter(o -> !o.isPlateforme())
                .sorted(Comparator.comparing(Organisation::getDateCreation,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .map(organisationService::versDto).toList();
    }

    private static long compter(List<OrganisationDto.Reponse> clients, StatutOrganisation statut) {
        return clients.stream().filter(c -> c.status() == statut).count();
    }

    private static int somme(List<Facture> factures, Function<Facture, Boolean> filtre) {
        return factures.stream().filter(filtre::apply).mapToInt(Facture::getMontant).sum();
    }

    private String motDePasseInconnu() {
        return encodeur.encode(UUID.randomUUID().toString() + UUID.randomUUID().toString().substring(0, 20));
    }

    private static <T> void si(T valeur, java.util.function.Consumer<T> action) {
        if (valeur != null) {
            action.accept(valeur);
        }
    }

    private static PlateformeDto.Membre versDto(Utilisateur m) {
        return new PlateformeDto.Membre(m.getId(), m.getNom(), m.getEmail(), m.getRolePlateforme(), m.isActif(),
                m.getDerniereConnexion());
    }

    private static PlateformeDto.Parametres versDto(ParametresPlateforme p) {
        return new PlateformeDto.Parametres(p.getNom(), p.getDomaine(), p.getEmailSupport(), p.getJoursEssai(),
                p.getDevise(), p.isInscriptionEntreprise(), p.isAssistantIa(), p.isMaintenance());
    }
}
