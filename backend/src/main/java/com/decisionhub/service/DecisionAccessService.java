package com.decisionhub.service;

import com.decisionhub.entity.Decision;
import com.decisionhub.entity.User;
import com.decisionhub.enums.DecisionStatus;
import com.decisionhub.enums.Visibility;
import com.decisionhub.exception.ResourceNotFoundException;
import com.decisionhub.repository.CommunityMemberRepository;
import com.decisionhub.repository.DecisionRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

/** One place for the rule "who may see or change a decision". */
@Service
public class DecisionAccessService {

    private final DecisionRepository decisionRepository;
    private final CommunityMemberRepository memberRepository;

    public DecisionAccessService(DecisionRepository decisionRepository, CommunityMemberRepository memberRepository) {
        this.decisionRepository = decisionRepository;
        this.memberRepository = memberRepository;
    }

    /** The owner sees everything. Others see only published (not DRAFT) public or community decisions. */
    public boolean canView(Decision decision, User user) {
        if (decision.getOwnerId().equals(user.getId())) {
            return true;
        }
        if (DecisionStatus.DRAFT.name().equals(decision.getStatus())) {
            return false;
        }
        if (Visibility.PUBLIC.name().equals(decision.getVisibility())) {
            return true;
        }
        return Visibility.COMMUNITY.name().equals(decision.getVisibility())
                && decision.getCommunityId() != null
                && memberRepository.existsByCommunityIdAndUserId(decision.getCommunityId(), user.getId());
    }

    /** Returns 404 (not 403) when the user may not see it, so private decisions stay hidden. */
    public Decision getViewable(String decisionId, User user) {
        Decision decision = decisionRepository.findById(decisionId)
                .orElseThrow(() -> new ResourceNotFoundException("Decision not found"));
        if (!canView(decision, user)) {
            throw new ResourceNotFoundException("Decision not found");
        }
        return decision;
    }

    public Decision getOwned(String decisionId, User user) {
        Decision decision = getViewable(decisionId, user);
        if (!decision.getOwnerId().equals(user.getId())) {
            throw new AccessDeniedException("Only the owner can change this decision");
        }
        return decision;
    }
}
