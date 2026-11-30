package com.decisionhub.repository;

import com.decisionhub.entity.SavedDecision;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface SavedDecisionRepository extends JpaRepository<SavedDecision, String> {

    List<SavedDecision> findByUserIdOrderByCreatedAtDesc(String userId);

    List<SavedDecision> findByUserIdAndDecisionIdIn(String userId, Collection<String> decisionIds);

    Optional<SavedDecision> findByUserIdAndDecisionId(String userId, String decisionId);

    List<SavedDecision> findByDecisionId(String decisionId);

    long countByDecisionId(String decisionId);
}
