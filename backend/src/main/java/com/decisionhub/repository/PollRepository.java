package com.decisionhub.repository;

import com.decisionhub.entity.Poll;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface PollRepository extends JpaRepository<Poll, String> {

    List<Poll> findByDecisionIdOrderByCreatedAtDesc(String decisionId);

    List<Poll> findByDecisionIdAndStatus(String decisionId, String status);

    /** Open polls whose closing time falls inside the window (used by the voting reminders). */
    List<Poll> findByStatusAndClosesAtBetween(String status, java.time.LocalDateTime from, java.time.LocalDateTime to);

    List<Poll> findByDecisionIdIn(Collection<String> decisionIds);

    long countByCreatedBy(String createdBy);
}
