package com.studyassistent.backend.repository;

import com.studyassistent.backend.model.Workspace;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface WorkspaceRepository extends MongoRepository<Workspace, String> {

    List<Workspace> findByUserIdOrderByUpdatedAtDesc(String userId);

    Optional<Workspace> findByIdAndUserId(String id, String userId);
}