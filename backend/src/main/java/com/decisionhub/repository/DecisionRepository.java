package com.decisionhub.repository;

import com.decisionhub.entity.Decision;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface DecisionRepository extends JpaRepository<Decision, String> {

    List<Decision> findByOwnerIdOrderByCreatedAtDesc(String ownerId);

    List<Decision> findByVisibilityAndStatusNotOrderByCreatedAtDesc(String visibility, String status);

    List<Decision> findByVisibilityAndCommunityIdInAndStatusNotOrderByCreatedAtDesc(
            String visibility, Collection<String> communityIds, String status);

    List<Decision> findByCommunityIdOrderByCreatedAtDesc(String communityId);
}
