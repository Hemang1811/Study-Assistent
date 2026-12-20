package com.studyassistant.backend.service;

import com.google.genai.Client;
import com.google.genai.types.Content;
import com.google.genai.types.GenerateContentConfig;
import com.google.genai.types.GenerateContentResponse;
import com.google.genai.types.GenerateContentResponseUsageMetadata;
import com.google.genai.types.Part;
import com.studyassistant.backend.model.Message;
import com.studyassistant.backend.model.User;
import com.studyassistant.backend.model.Workspace;
import com.studyassistant.backend.repository.MessageRepository;
import com.studyassistant.backend.repository.UserRepository;
import com.studyassistant.backend.repository.WorkspaceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Service
@RequiredArgsConstructor
public class GeminiChatService {

    private final Client geminiClient;
    private final WorkspaceRepository workspaceRepository;
    private final MessageRepository messageRepository;
    private final UserRepository userRepository;

    @Value("${gemini.model:gemini-2.5-flash}")
    private String modelName;

    public Message sendMessage(User currentUser, String workspaceId, String userPrompt) {
        Workspace workspace = workspaceRepository.findByIdAndUserId(workspaceId, currentUser.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Workspace not found"));

        // 1. Fetch last 20 messages (newest first) and reverse into chronological order
        List<Message> recentMessages = messageRepository.findTop20ByWorkspaceIdOrderByTimestampDesc(workspaceId);
        Collections.reverse(recentMessages);

        List<Content> conversationHistory = new ArrayList<>();
        for (Message msg : recentMessages) {
            String role = "USER".equalsIgnoreCase(msg.getSenderType()) ? "user" : "model";
            conversationHistory.add(
                    Content.fromParts(Part.fromText(msg.getContent()))
                            .toBuilder()
                            .role(role)
                            .build()
            );
        }

        // 2. Append the user's new prompt at the end of the conversation
        conversationHistory.add(
                Content.fromParts(Part.fromText(userPrompt))
                        .toBuilder()
                        .role("user")
                        .build()
        );

        // 3. Configure Gemini with the workspace's tailored system instruction
        GenerateContentConfig config = GenerateContentConfig.builder()
                .systemInstruction(Content.fromParts(Part.fromText(workspace.getSystemPrompt())))
                .temperature(0.7f)
                .build();

        // 4. Call Gemini 2.5 Flash
        GenerateContentResponse response =
                geminiClient.models.generateContent(modelName, conversationHistory, config);

        String replyText = (response.text() != null && !response.text().isBlank())
                ? response.text()
                : "I could not generate a response. Please try again.";

        int tokensUsed = response.usageMetadata()
                .flatMap(GenerateContentResponseUsageMetadata::totalTokenCount)
                .orElse(0);

        // 5. Persist both turns in MongoDB
        messageRepository.save(Message.builder()
                .workspaceId(workspaceId)
                .senderType("USER")
                .content(userPrompt)
                .tokensUsed(0)
                .timestamp(Instant.now())
                .build());

        Message modelMessage = messageRepository.save(Message.builder()
                .workspaceId(workspaceId)
                .senderType("MODEL")
                .content(replyText)
                .tokensUsed(tokensUsed)
                .timestamp(Instant.now())
                .build());

        // 6. Update user token quota & workspace activity timestamp
        currentUser.setTotalTokensConsumed(currentUser.getTotalTokensConsumed() + tokensUsed);
        userRepository.save(currentUser);

        workspace.setUpdatedAt(Instant.now());
        workspaceRepository.save(workspace);

        return modelMessage;
    }

    public List<Message> getChatHistory(User currentUser, String workspaceId) {
        workspaceRepository.findByIdAndUserId(workspaceId, currentUser.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Workspace not found"));

        return messageRepository.findByWorkspaceIdOrderByTimestampAsc(workspaceId);
    }
}