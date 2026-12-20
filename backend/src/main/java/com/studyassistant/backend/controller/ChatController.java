package com.studyassistant.backend.controller;

import com.studyassistant.backend.dto.ChatRequest;
import com.studyassistant.backend.model.Message;
import com.studyassistant.backend.model.User;
import com.studyassistant.backend.service.GeminiChatService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
public class ChatController {

    private final GeminiChatService geminiChatService;

    @PostMapping("/{workspaceId}")
    public ResponseEntity<?> sendMessage(
            @AuthenticationPrincipal User currentUser,
            @PathVariable String workspaceId,
            @RequestBody ChatRequest request) {

        if (request.getMessage() == null || request.getMessage().isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Message cannot be empty"));
        }

        Message reply = geminiChatService.sendMessage(
                currentUser,
                workspaceId,
                request.getMessage().trim()
        );

        return ResponseEntity.ok(reply);
    }

    @GetMapping("/{workspaceId}/history")
    public ResponseEntity<List<Message>> getChatHistory(
            @AuthenticationPrincipal User currentUser,
            @PathVariable String workspaceId) {

        List<Message> history = geminiChatService.getChatHistory(currentUser, workspaceId);
        return ResponseEntity.ok(history);
    }
}