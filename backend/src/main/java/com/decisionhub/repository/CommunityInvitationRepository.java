package com.decisionhub.repository;

import com.decisionhub.entity.CommunityInvitation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CommunityInvitationRepository extends JpaRepository<CommunityInvitation, String> {

    List<CommunityInvitation> findByCommunityIdOrderByCreatedAtDesc(String communityId);

    Optional<CommunityInvitation> findByCommunityIdAndInviteeEmail(String communityId, String inviteeEmail);

    List<CommunityInvitation> findByInviteeIdOrInviteeEmailOrderByCreatedAtDesc(String inviteeId, String inviteeEmail);
}
