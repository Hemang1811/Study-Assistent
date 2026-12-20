package com.studyassistant.backend.dto;

import lombok.Data;

@Data
public class WorkspaceRequest{
    private String title;
    private String topic;
    private String mode;
}