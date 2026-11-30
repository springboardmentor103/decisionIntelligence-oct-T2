package com.decisionhub.service;

import com.decisionhub.entity.CommunityMember;
import com.decisionhub.entity.Decision;
import com.decisionhub.entity.User;
import com.decisionhub.enums.CommunityRole;
import com.decisionhub.enums.RoleName;
import com.decisionhub.repository.CommunityMemberRepository;
import org.springframework.stereotype.Service;

/**
 * One place for "who may moderate what".
 * Account roles (ADMIN / MODERATOR) work everywhere; community roles work inside that community only.
 */
@Service
public class RoleAccessService {

    private final CommunityMemberRepository memberRepository;

    public RoleAccessService(CommunityMemberRepository memberRepository) {
        this.memberRepository = memberRepository;
    }

    public boolean isSiteAdmin(User user) {
        return hasRole(user, RoleName.ADMIN);
    }

    /** Site moderator or site admin. */
    public boolean isSiteModerator(User user) {
        return hasRole(user, RoleName.ADMIN) || hasRole(user, RoleName.MODERATOR);
    }

    /** The user's role in a community (ADMIN, MODERATOR, MEMBER) or null when not a member. */
    public String communityRole(String communityId, String userId) {
        if (communityId == null) {
            return null;
        }
        return memberRepository.findByCommunityIdAndUserId(communityId, userId)
                .map(CommunityMember::getRole)
                .orElse(null);
    }

    public boolean isCommunityManager(String communityId, String userId) {
        String role = communityRole(communityId, userId);
        return CommunityRole.ADMIN.name().equals(role) || CommunityRole.MODERATOR.name().equals(role);
    }

    /** Site moderators, the decision owner, and the community's admins and moderators may moderate a decision. */
    public boolean canModerate(Decision decision, User user) {
        return isSiteModerator(user)
                || decision.getOwnerId().equals(user.getId())
                || isCommunityManager(decision.getCommunityId(), user.getId());
    }

    private boolean hasRole(User user, RoleName name) {
        return user.getRoles().stream().anyMatch(role -> role.getName() == name);
    }
}
