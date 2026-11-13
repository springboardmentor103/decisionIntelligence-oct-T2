package com.decisionhub.repository;

import com.decisionhub.entity.DecisionOption;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface DecisionOptionRepository extends JpaRepository<DecisionOption, String> {

    List<DecisionOption> findByDecisionIdOrderByDisplayOrderAscCreatedAtAsc(String decisionId);

    List<DecisionOption> findByDecisionIdInOrderByDisplayOrderAscCreatedAtAsc(Collection<String> decisionIds);

    long countByDecisionId(String decisionId);
}
