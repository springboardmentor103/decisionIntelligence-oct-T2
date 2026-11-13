package com.decisionhub.repository;

import com.decisionhub.entity.OptionScore;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface OptionScoreRepository extends JpaRepository<OptionScore, String> {

    List<OptionScore> findByOptionIdIn(Collection<String> optionIds);

    List<OptionScore> findByOptionId(String optionId);
}
