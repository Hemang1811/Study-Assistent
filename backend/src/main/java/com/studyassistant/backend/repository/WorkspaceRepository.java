package com.studyassistant.backend.repository;

import org.springframework.data.mongodb.repository.MongoRepository;

import com.studyassistant.backend.model.Workspace;

import java.util.List;
import java.util.Optional;

public interface WorkspaceRepository extends MongoRepository<Workspace, String> {

    List<Workspace> findByUserIdOrderByUpdatedAtDesc(String userId);

    Optional<Workspace> findByIdAndUserId(String id, String userId);
}