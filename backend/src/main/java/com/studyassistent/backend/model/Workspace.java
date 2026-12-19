package com.studyassistent.backend.model;

import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;
import lombok.Data;
import lombok.Builder;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "workspaces")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor

public class Workspace{
    @Id
    private String Id;

    @Indexed
    private String userId;

    private String title;

    private String systemPrompt;

    @Builder.Default
    private Instant updatedAt = Instant.now();
}