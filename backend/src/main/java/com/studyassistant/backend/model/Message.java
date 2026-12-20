package com.studyassistant.backend.model;

import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;
import lombok.Data;
import lombok.Builder;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
@Document(collection= "message")
@CompoundIndex(name="workspace_time_idx", def = "{'workspaceId':1, 'timestamp':1}")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Message {

    @Id
    private String id;

    @Indexed
    private String workspaceId;
    private String senderType;
    private String content;
    private int tokensUsed;

    @Indexed
    @Builder.Default
    private Instant timestamp = Instant.now();

}