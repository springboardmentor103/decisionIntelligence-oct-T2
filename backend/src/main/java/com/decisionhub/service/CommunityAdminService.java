package com.decisionhub.service;

import com.decisionhub.dto.CommunityDtos.MemberResponse;
import com.decisionhub.dto.ModerationDtos.ChangeMemberRoleRequest;
import com.decisionhub.entity.Community;
import com.decisionhub.entity.CommunityMember;
import com.decisionhub.entity.User;
import com.decisionhub.enums.CommunityRole;
import com.decisionhub.enums.NotificationType;
import com.decisionhub.exception.BadRequestException;
import com.decisionhub.exception.ResourceNotFoundException;
import com.decisionhub.repository.CommunityMemberRepository;
import com.decisionhub.repository.CommunityRepository;
import com.decisionhub.repository.UserRepository;
import com.decisionhub.util.EnumParser;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Community admins and moderators managing members: change a role, remove a member. */
@Service
public class CommunityAdminService {

    private final CommunityRepository communityRepository;
    private final CommunityMemberRepository memberRepository;
    private final UserRepository userRepository;
    private final RoleAccessService roles;
    private final NotificationService notifications;
    private final AuditService audit;
    private final CurrentUserService currentUser;

    public CommunityAdminService(CommunityRepository communityRepository,
                                 CommunityMemberRepository memberRepository,
                                 UserRepository userRepository,
                                 RoleAccessService roles,
                                 NotificationService notifications,
                                 AuditService audit,
                                 CurrentUserService currentUser) {
        this.communityRepository = communityRepository;
        this.memberRepository = memberRepository;
        this.userRepository = userRepository;
        this.roles = roles;
        this.notifications = notifications;
        this.audit = audit;
        this.currentUser = currentUser;
    }

    /** Only a community ADMIN (or a site admin) can promote or demote members. */
    @Transactional
    public MemberResponse changeRole(String email, String communityId, String targetUserId,
                                     ChangeMemberRoleRequest request) {
        User actor = currentUser.require(email);
        Community community = findCommunity(communityId);
        boolean communityAdmin = CommunityRole.ADMIN.name().equals(roles.communityRole(communityId, actor.getId()));
        if (!communityAdmin && !roles.isSiteAdmin(actor)) {
            throw new AccessDeniedException("Only a community admin can change roles");
        }
        CommunityRole newRole = EnumParser.parse(CommunityRole.class, request.role(), "role");
        CommunityMember member = findMember(communityId, targetUserId);
        if (community.getCreatorId().equals(targetUserId)) {
            throw new BadRequestException("The role of the community creator cannot be changed");
        }
        String oldRole = member.getRole();
        if (oldRole.equals(newRole.name())) {
            throw new BadRequestException("This member is already " + newRole);
        }
        member.setRole(newRole.name());
        memberRepository.save(member);

        notifications.notify(targetUserId, NotificationType.ROLE_CHANGED,
                "Your role in " + community.getName() + " changed",
                "You are now " + newRole + " (was " + oldRole + ").", "/communities/" + communityId);
        audit.log(actor.getId(), "MEMBER_ROLE_CHANGED", "COMMUNITY", communityId,
                "User " + targetUserId + ": " + oldRole + " -> " + newRole);
        return toResponse(member);
    }

    /** Admins and moderators can remove members. A moderator cannot remove another moderator or an admin. */
    @Transactional
    public void removeMember(String email, String communityId, String targetUserId) {
        User actor = currentUser.require(email);
        Community community = findCommunity(communityId);
        String actorRole = roles.communityRole(communityId, actor.getId());
        boolean communityAdmin = CommunityRole.ADMIN.name().equals(actorRole);
        boolean communityModerator = CommunityRole.MODERATOR.name().equals(actorRole);
        if (!communityAdmin && !communityModerator && !roles.isSiteModerator(actor)) {
            throw new AccessDeniedException("Only community admins and moderators can remove members");
        }
        if (actor.getId().equals(targetUserId)) {
            throw new BadRequestException("Use 'leave community' to remove yourself");
        }
        CommunityMember member = findMember(communityId, targetUserId);
        if (community.getCreatorId().equals(targetUserId)) {
            throw new BadRequestException("The community creator cannot be removed");
        }
        boolean targetIsManager = !CommunityRole.MEMBER.name().equals(member.getRole());
        if (targetIsManager && !communityAdmin && !roles.isSiteAdmin(actor)) {
            throw new AccessDeniedException("Only a community admin can remove a moderator or admin");
        }
        memberRepository.delete(member);

        notifications.notify(targetUserId, NotificationType.MEMBER_REMOVED,
                "You were removed from " + community.getName(),
                "A community moderator removed you from this community.", "/communities");
        audit.log(actor.getId(), "MEMBER_REMOVED", "COMMUNITY", communityId, "User " + targetUserId);
    }

    // ------------------------------------------------------------------ private

    private Community findCommunity(String communityId) {
        return communityRepository.findById(communityId)
                .orElseThrow(() -> new ResourceNotFoundException("Community not found"));
    }

    private CommunityMember findMember(String communityId, String userId) {
        return memberRepository.findByCommunityIdAndUserId(communityId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("That user is not a member of this community"));
    }

    private MemberResponse toResponse(CommunityMember member) {
        String name = userRepository.findById(member.getUserId()).map(User::getFullName).orElse(null);
        return new MemberResponse(member.getUserId(), name, member.getRole(), member.getCreatedAt());
    }
}
