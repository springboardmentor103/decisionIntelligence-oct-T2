package com.decisionhub.repository;

import com.decisionhub.entity.CommunityMember;
import com.decisionhub.entity.CommunityMemberId;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface CommunityMemberRepository extends JpaRepository<CommunityMember, CommunityMemberId> {

    List<CommunityMember> findByUserId(String userId);

    List<CommunityMember> findByCommunityId(String communityId);

    List<CommunityMember> findByCommunityIdIn(Collection<String> communityIds);

    Optional<CommunityMember> findByCommunityIdAndUserId(String communityId, String userId);

    boolean existsByCommunityIdAndUserId(String communityId, String userId);

    long countByCommunityId(String communityId);
}
