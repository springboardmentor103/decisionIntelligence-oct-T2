package com.decisionhub.repository;

import com.decisionhub.entity.ComparisonCriterion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ComparisonCriterionRepository extends JpaRepository<ComparisonCriterion, String> {

    List<ComparisonCriterion> findByDecisionIdOrderByDisplayOrderAscCreatedAtAsc(String decisionId);

    boolean existsByDecisionIdAndNameIgnoreCase(String decisionId, String name);

    long countByDecisionId(String decisionId);
}
