package com.decisionhub.repository;

import com.decisionhub.entity.DecisionInvitation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DecisionInvitationRepository extends JpaRepository<DecisionInvitation, String> {

    List<DecisionInvitation> findByDecisionIdOrderByCreatedAtDesc(String decisionId);

    Optional<DecisionInvitation> findByDecisionIdAndInviteeEmail(String decisionId, String inviteeEmail);

    /** Invitations that belong to this person, found by account id or by the email they were invited with. */
    List<DecisionInvitation> findByInviteeIdOrInviteeEmailOrderByCreatedAtDesc(String inviteeId, String inviteeEmail);

    boolean existsByDecisionIdAndInviteeIdAndStatusNot(String decisionId, String inviteeId, String status);
}
