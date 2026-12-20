package com.studyassistant.backend.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import com.studyassistant.backend.dto.WorkspaceRequest;
import com.studyassistant.backend.model.User;
import com.studyassistant.backend.model.Workspace;
import com.studyassistant.backend.repository.MessageRepository;
import com.studyassistant.backend.repository.WorkspaceRepository;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/workspaces")
@RequiredArgsConstructor
public class WorkspaceController {

    private final WorkspaceRepository workspaceRepository;
    private final MessageRepository messageRepository;

    @PostMapping
    public ResponseEntity<?> createWorkspace(
            @AuthenticationPrincipal User currentUser,
            @RequestBody WorkspaceRequest request) {

        if (request.getTitle() == null || request.getTitle().isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Workspace title is required"));
        }

        String topic = (request.getTopic() != null && !request.getTopic().isBlank())
                ? request.getTopic().trim()
                : request.getTitle().trim();

        String systemPrompt = buildSystemPrompt(topic, request.getMode());

        Workspace workspace = Workspace.builder()
                .userId(currentUser.getId())
                .title(request.getTitle().trim())
                .systemPrompt(systemPrompt)
                .updatedAt(Instant.now())
                .build();

        Workspace saved = workspaceRepository.save(workspace);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @GetMapping
    public ResponseEntity<List<Workspace>> getUserWorkspaces(
            @AuthenticationPrincipal User currentUser) {

        List<Workspace> workspaces =
                workspaceRepository.findByUserIdOrderByUpdatedAtDesc(currentUser.getId());
        return ResponseEntity.ok(workspaces);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteWorkspace(
            @AuthenticationPrincipal User currentUser,
            @PathVariable String id) {

        return workspaceRepository.findByIdAndUserId(id, currentUser.getId())
                .map(workspace -> {
                    messageRepository.deleteByWorkspaceId(workspace.getId());
                    workspaceRepository.delete(workspace);
                    return ResponseEntity.ok(Map.of("message", "Workspace deleted"));
                })
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("error", "Workspace not found")));
    }

    private String buildSystemPrompt(String topic, String mode) {
        if ("INTERVIEW".equalsIgnoreCase(mode)) {
            return "You are a senior staff engineer conducting a rigorous technical interview on "
                    + topic + ". Ask one focused question at a time, evaluate the candidate's "
                    + "reasoning, provide constructive feedback, and progressively increase difficulty.";
        }
        return "You are an expert AI study tutor specializing in " + topic
                + ". Explain concepts clearly with step-by-step breakdowns, concrete examples, "
                + "and check understanding with brief follow-up questions.";
    }
}