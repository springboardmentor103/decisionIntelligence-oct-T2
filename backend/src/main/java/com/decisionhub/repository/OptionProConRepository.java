package com.decisionhub.repository;

import com.decisionhub.entity.OptionProCon;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface OptionProConRepository extends JpaRepository<OptionProCon, String> {

    List<OptionProCon> findByOptionIdInOrderByCreatedAtAsc(Collection<String> optionIds);
}
