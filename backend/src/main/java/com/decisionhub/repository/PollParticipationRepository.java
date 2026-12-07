package com.decisionhub.repository;

import com.decisionhub.entity.PollParticipation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface PollParticipationRepository extends JpaRepository<PollParticipation, String> {

    boolean existsByPollIdAndUserId(String pollId, String userId);

    long countByPollId(String pollId);

    List<PollParticipation> findByPollId(String pollId);

    long countByUserId(String userId);

    List<PollParticipation> findByUserId(String userId);

    List<PollParticipation> findByPollIdInAndUserId(Collection<String> pollIds, String userId);

    List<PollParticipation> findByPollIdAndUserId(String pollId, String userId);

    void deleteByPollIdAndUserId(String pollId, String userId);
}
