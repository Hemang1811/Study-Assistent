package com.studyassistant.backend.repository;

import org.springframework.data.mongodb.repository.MongoRepository;

import com.studyassistant.backend.model.Message;

import java.util.List;

public interface MessageRepository extends MongoRepository<Message, String> {

    List<Message> findTop20ByWorkspaceIdOrderByTimestampDesc(String workspaceId);

    List<Message> findByWorkspaceIdOrderByTimestampAsc(String workspaceId);

    void deleteByWorkspaceId(String workspaceId);
}