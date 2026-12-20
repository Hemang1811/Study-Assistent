package com.studyassistant.backend.model;

import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;
import lombok.Data;
import lombok.Builder;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection= "users" )
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor

public class User{
    @Id
    private String id;

    @Indexed(unique = true)
    private String email;
    private String passwordHash;

    @Builder.Default
    private RateLimitTier rateLimitTier = RateLimitTier.FREE;

    @Builder.Default
    private long totalTokensConsumed = 0L;

    @Builder.Default
    private Instant createdAt = Instant.now();
}

