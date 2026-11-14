package com.decisionhub.repository;

import com.decisionhub.entity.Vote;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface VoteRepository extends JpaRepository<Vote, String> {

    List<Vote> findByPollId(String pollId);

    List<Vote> findByPollIdAndUserId(String pollId, String userId);

    void deleteByPollIdAndUserId(String pollId, String userId);
}
