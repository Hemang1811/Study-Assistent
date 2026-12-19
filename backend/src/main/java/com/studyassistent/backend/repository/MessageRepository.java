package com.studyassistent.backend.repository;

import com.studyassistent.backend.model.Message;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface MessageRepository extends MongoRepository<Message, String> {

    List<Message> findTop20ByWorkspaceIdOrderByTimestampDesc(String workspaceId);

    List<Message> findByWorkspaceIdOrderByTimestampAsc(String workspaceId);
}