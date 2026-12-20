package com.studyassistant.backend.dto;

import lombok.Data;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;
import lombok.Builder;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class AuthResponse{
    private String token;
    private String userId;
    private String email;
    private String rateLimitTier;
}