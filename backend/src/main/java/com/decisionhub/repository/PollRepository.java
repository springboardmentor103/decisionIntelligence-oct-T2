package com.decisionhub.repository;

import com.decisionhub.entity.Poll;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface PollRepository extends JpaRepository<Poll, String> {

    List<Poll> findByDecisionIdOrderByCreatedAtDesc(String decisionId);

    List<Poll> findByDecisionIdAndStatus(String decisionId, String status);
}
