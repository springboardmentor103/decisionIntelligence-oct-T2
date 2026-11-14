package com.decisionhub.repository;

import com.decisionhub.entity.PollOption;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface PollOptionRepository extends JpaRepository<PollOption, String> {

    List<PollOption> findByPollIdOrderByDisplayOrderAsc(String pollId);

    List<PollOption> findByPollIdInOrderByDisplayOrderAsc(Collection<String> pollIds);
}
