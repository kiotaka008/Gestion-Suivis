package com.gestionsuivis.backend.controller;

import com.gestionsuivis.backend.config.PaginationConfig;
import com.gestionsuivis.backend.dto.PageResponse;
import com.gestionsuivis.backend.dto.assistant.AnalyseRisquesResponse;
import com.gestionsuivis.backend.dto.assistant.ConversationResponse;
import com.gestionsuivis.backend.dto.assistant.MessageAssistantResponse;
import com.gestionsuivis.backend.dto.assistant.MessageChatRequest;
import com.gestionsuivis.backend.dto.assistant.MessageChatResponse;
import com.gestionsuivis.backend.dto.assistant.RapportIaRequest;
import com.gestionsuivis.backend.dto.assistant.RapportIaResponse;
import com.gestionsuivis.backend.dto.ia.SanteServiceIa;
import com.gestionsuivis.backend.service.ia.AssistantIaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
public class AssistantIaController {

    private final AssistantIaService service;

    @PostMapping("/chat")
    public MessageChatResponse discuter(@Valid @RequestBody MessageChatRequest requete) {
        return service.discuter(requete);
    }

    @GetMapping("/conversations")
    public PageResponse<ConversationResponse> conversations(
            @RequestParam(required = false) Integer page, @RequestParam(required = false) Integer perPage) {
        return service.listerConversations(PaginationConfig.creer(page, perPage, null, null, Map.of(),
                Sort.by(Sort.Direction.DESC, "dateCreation")));
    }

    @GetMapping("/conversations/{id}/messages")
    public PageResponse<MessageAssistantResponse> messages(
            @PathVariable UUID id, @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer perPage) {
        return service.listerMessages(id, PaginationConfig.creer(page, perPage, null, null, Map.of(), Sort.unsorted()));
    }

    @DeleteMapping("/conversations/{id}")
    public ResponseEntity<Void> supprimerConversation(@PathVariable UUID id) {
        service.supprimerConversation(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/projects/{id}/risk-analysis")
    public AnalyseRisquesResponse analyserRisques(@PathVariable UUID id) {
        return service.analyserRisques(id);
    }

    @PostMapping("/reports")
    public RapportIaResponse genererRapport(@Valid @RequestBody RapportIaRequest requete) {
        return service.genererRapport(requete);
    }

    @GetMapping("/health")
    public SanteServiceIa sante() {
        return service.sante();
    }

    @PostMapping(value = "/analyze-document", consumes = MediaType.MULTIPART_FORM_DATA_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> analyserDocument(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "prompt", required = false) String prompt
    ) {
        try {
            String resultat = service.analyserDocument(file, prompt);
            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(resultat);
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body("{\"error\": \"Erreur lors de la lecture du fichier.\"}");
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body("{\"error\": \"Erreur du service IA : " + e.getMessage() + "\"}");
        }
    }

    // --- NOUVELLE ROUTE : ANALYSE D'IMAGE ---
    @PostMapping(value = "/analyze-image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> analyserImage(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "prompt", required = false) String prompt
    ) {
        try {
            String resultat = service.analyserImage(file, prompt);
            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(resultat);
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body("{\"error\": \"Erreur lors de la lecture de l'image.\"}");
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body("{\"error\": \"Erreur du service IA : " + e.getMessage() + "\"}");
        }
    }
}