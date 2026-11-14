package com.decisionhub.repository;

import com.decisionhub.entity.Community;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface CommunityRepository extends JpaRepository<Community, String> {

    List<Community> findAllByOrderByCreatedAtDesc();

    boolean existsByNameIgnoreCase(String name);
}
