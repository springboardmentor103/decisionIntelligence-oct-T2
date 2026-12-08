package com.decisionhub.service;

import com.decisionhub.dto.InvitationDtos.InvitationResponse;
import com.decisionhub.entity.CommunityInvitation;
import com.decisionhub.entity.CommunityMember;
import com.decisionhub.entity.Community;
import com.decisionhub.entity.Decision;
import com.decisionhub.entity.DecisionInvitation;
import com.decisionhub.entity.User;
import com.decisionhub.enums.CommunityRole;
import com.decisionhub.enums.NotificationType;
import com.decisionhub.exception.BadRequestException;
import com.decisionhub.exception.ConflictException;
import com.decisionhub.exception.ResourceNotFoundException;
import com.decisionhub.repository.CommunityInvitationRepository;
import com.decisionhub.repository.CommunityMemberRepository;
import com.decisionhub.repository.CommunityRepository;
import com.decisionhub.repository.DecisionInvitationRepository;
import com.decisionhub.repository.DecisionRepository;
import com.decisionhub.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Invitations by email: to vote on a decision (the owner invites) or to join a community (a community
 * admin/moderator invites). The invited person gets a notification (and an email when mail is set up)
 * and accepts or declines. Accepting a decision invitation lets them see the decision and vote;
 * accepting a community invitation makes them a member (also for private communities).
 */
@Service
public class InvitationService {

    private static final String PENDING = "PENDING";
    private static final String ACCEPTED = "ACCEPTED";
    private static final String DECLINED = "DECLINED";

    private final DecisionInvitationRepository decisionInvitations;
    private final CommunityInvitationRepository communityInvitations;
    private final DecisionRepository decisionRepository;
    private final CommunityRepository communityRepository;
    private final CommunityMemberRepository memberRepository;
    private final UserRepository userRepository;
    private final DecisionAccessService access;
    private final RoleAccessService roles;
    private final CurrentUserService currentUser;
    private final NotificationService notifications;
    private final MailService mailService;
    private final String frontendUrl;

    public InvitationService(DecisionInvitationRepository decisionInvitations,
                             CommunityInvitationRepository communityInvitations,
                             DecisionRepository decisionRepository,
                             CommunityRepository communityRepository,
                             CommunityMemberRepository memberRepository,
                             UserRepository userRepository,
                             DecisionAccessService access,
                             RoleAccessService roles,
                             CurrentUserService currentUser,
                             NotificationService notifications,
                             MailService mailService,
                             @Value("${app.frontend-url:http://localhost:5173}") String frontendUrl) {
        this.decisionInvitations = decisionInvitations;
        this.communityInvitations = communityInvitations;
        this.decisionRepository = decisionRepository;
        this.communityRepository = communityRepository;
        this.memberRepository = memberRepository;
        this.userRepository = userRepository;
        this.access = access;
        this.roles = roles;
        this.currentUser = currentUser;
        this.notifications = notifications;
        this.mailService = mailService;
        this.frontendUrl = frontendUrl.endsWith("/") ? frontendUrl.substring(0, frontendUrl.length() - 1) : frontendUrl;
    }

    // ------------------------------------------------------------------ decisions

    @Transactional
    public InvitationResponse inviteToDecision(String email, String decisionId, String targetEmail) {
        User inviter = currentUser.require(email);
        Decision decision = access.getOwned(decisionId, inviter);
        String wanted = normalize(targetEmail);
        if (wanted.equals(inviter.getEmail().toLowerCase())) {
            throw new BadRequestException("You cannot invite yourself");
        }
        if (decisionInvitations.findByDecisionIdAndInviteeEmail(decisionId, wanted).isPresent()) {
            throw new ConflictException("This person is already invited");
        }
        Optional<User> invitee = userRepository.findByEmail(wanted);

        DecisionInvitation invitation = new DecisionInvitation();
        invitation.setDecisionId(decisionId);
        invitation.setInvitedBy(inviter.getId());
        invitation.setInviteeEmail(wanted);
        invitation.setInviteeId(invitee.map(User::getId).orElse(null));
        invitation.setStatus(PENDING);
        invitation = decisionInvitations.save(invitation);

        String link = "/decisions/" + decisionId;
        invitee.ifPresent(u -> notifications.notify(u.getId(), NotificationType.DECISION_INVITATION,
                inviter.getFullName() + " invited you to vote",
                "Decision: \"" + decision.getTitle() + "\"", link));
        mailService.sendInvitation(wanted, inviter.getFullName(), "vote on \"" + decision.getTitle() + "\"", frontendUrl + link);
        return toResponse(invitation, "DECISION", decisionId, decision.getTitle(), inviter.getFullName());
    }

    @Transactional(readOnly = true)
    public List<InvitationResponse> listForDecision(String email, String decisionId) {
        User owner = currentUser.require(email);
        Decision decision = access.getOwned(decisionId, owner);
        List<DecisionInvitation> all = decisionInvitations.findByDecisionIdOrderByCreatedAtDesc(decisionId);
        Map<String, String> names = names(all.stream().map(DecisionInvitation::getInvitedBy).toList());
        List<InvitationResponse> result = new ArrayList<>();
        for (DecisionInvitation i : all) {
            result.add(toResponse(i, "DECISION", decisionId, decision.getTitle(), names.get(i.getInvitedBy())));
        }
        return result;
    }

    @Transactional
    public void cancelDecisionInvitation(String email, String decisionId, String invitationId) {
        User owner = currentUser.require(email);
        access.getOwned(decisionId, owner);
        DecisionInvitation invitation = decisionInvitations.findById(invitationId)
                .filter(i -> i.getDecisionId().equals(decisionId))
                .orElseThrow(() -> new ResourceNotFoundException("Invitation not found"));
        decisionInvitations.delete(invitation);
    }

    // ------------------------------------------------------------------ communities

    @Transactional
    public InvitationResponse inviteToCommunity(String email, String communityId, String targetEmail) {
        User inviter = currentUser.require(email);
        Community community = communityRepository.findById(communityId)
                .orElseThrow(() -> new ResourceNotFoundException("Community not found"));
        if (!roles.isSiteAdmin(inviter) && !roles.isCommunityManager(communityId, inviter.getId())) {
            throw new AccessDeniedException("Only community admins and moderators can invite people");
        }
        String wanted = normalize(targetEmail);
        Optional<User> invitee = userRepository.findByEmail(wanted);
        if (invitee.isPresent() && memberRepository.existsByCommunityIdAndUserId(communityId, invitee.get().getId())) {
            throw new ConflictException("This person is already a member");
        }
        Optional<CommunityInvitation> existing = communityInvitations.findByCommunityIdAndInviteeEmail(communityId, wanted);
        if (existing.isPresent() && PENDING.equals(existing.get().getStatus())) {
            throw new ConflictException("This person is already invited");
        }

        // A person who declined earlier can be invited again: the old row is reused.
        CommunityInvitation invitation = existing.orElseGet(CommunityInvitation::new);
        invitation.setCommunityId(communityId);
        invitation.setInvitedBy(inviter.getId());
        invitation.setInviteeEmail(wanted);
        invitation.setInviteeId(invitee.map(User::getId).orElse(null));
        invitation.setStatus(PENDING);
        invitation = communityInvitations.save(invitation);

        String link = "/communities/" + communityId;
        invitee.ifPresent(u -> notifications.notify(u.getId(), NotificationType.COMMUNITY_INVITATION,
                inviter.getFullName() + " invited you to join a community",
                "Community: \"" + community.getName() + "\"", link));
        mailService.sendInvitation(wanted, inviter.getFullName(), "join the community \"" + community.getName() + "\"", frontendUrl + link);
        return toResponse(invitation, "COMMUNITY", communityId, community.getName(), inviter.getFullName());
    }

    // ------------------------------------------------------------------ my invitations

    /** Pending invitations of the logged-in person (decisions and communities), newest first. */
    @Transactional
    public List<InvitationResponse> mine(String email) {
        User user = currentUser.require(email);
        String mail = user.getEmail().toLowerCase();
        List<InvitationResponse> result = new ArrayList<>();

        List<DecisionInvitation> dec = decisionInvitations.findByInviteeIdOrInviteeEmailOrderByCreatedAtDesc(user.getId(), mail);
        List<CommunityInvitation> com = communityInvitations.findByInviteeIdOrInviteeEmailOrderByCreatedAtDesc(user.getId(), mail);

        Map<String, String> names = names(java.util.stream.Stream.concat(
                dec.stream().map(DecisionInvitation::getInvitedBy),
                com.stream().map(CommunityInvitation::getInvitedBy)).toList());

        // One query for all decision titles and one for all community names (not one query per invitation).
        Map<String, String> decisionTitles = new HashMap<>();
        decisionRepository.findAllById(dec.stream().filter(i -> PENDING.equals(i.getStatus())).map(DecisionInvitation::getDecisionId).distinct().toList())
                .forEach(d -> decisionTitles.put(d.getId(), d.getTitle()));
        Map<String, String> communityNames = new HashMap<>();
        communityRepository.findAllById(com.stream().filter(i -> PENDING.equals(i.getStatus())).map(CommunityInvitation::getCommunityId).distinct().toList())
                .forEach(c -> communityNames.put(c.getId(), c.getName()));

        for (DecisionInvitation i : dec) {
            if (i.getInviteeId() == null) {
                i.setInviteeId(user.getId());   // invited before they signed up: link it now
                decisionInvitations.save(i);
            }
            if (PENDING.equals(i.getStatus())) {
                String title = decisionTitles.getOrDefault(i.getDecisionId(), "(deleted decision)");
                result.add(toResponse(i, "DECISION", i.getDecisionId(), title, names.get(i.getInvitedBy())));
            }
        }
        for (CommunityInvitation i : com) {
            if (i.getInviteeId() == null) {
                i.setInviteeId(user.getId());
                communityInvitations.save(i);
            }
            if (PENDING.equals(i.getStatus())) {
                String title = communityNames.getOrDefault(i.getCommunityId(), "(deleted community)");
                result.add(toResponse(i, "COMMUNITY", i.getCommunityId(), title, names.get(i.getInvitedBy())));
            }
        }
        result.sort(Comparator.comparing(InvitationResponse::createdAt, Comparator.nullsLast(Comparator.reverseOrder())));
        return result;
    }

    /** kind is "decisions" or "communities". */
    @Transactional
    public InvitationResponse respond(String email, String kind, String invitationId, boolean accept) {
        User user = currentUser.require(email);
        String mail = user.getEmail().toLowerCase();
        String newStatus = accept ? ACCEPTED : DECLINED;

        if ("decisions".equals(kind)) {
            DecisionInvitation invitation = decisionInvitations.findById(invitationId)
                    .filter(i -> user.getId().equals(i.getInviteeId()) || mail.equals(i.getInviteeEmail()))
                    .orElseThrow(() -> new ResourceNotFoundException("Invitation not found"));
            requirePending(invitation.getStatus());
            invitation.setInviteeId(user.getId());
            invitation.setStatus(newStatus);
            decisionInvitations.save(invitation);
            Decision decision = decisionRepository.findById(invitation.getDecisionId())
                    .orElseThrow(() -> new ResourceNotFoundException("Decision not found"));
            if (accept) {
                notifications.notify(invitation.getInvitedBy(), NotificationType.INVITATION_ACCEPTED,
                        user.getFullName() + " accepted your invitation",
                        "Decision: \"" + decision.getTitle() + "\"", "/decisions/" + decision.getId());
            }
            return toResponse(invitation, "DECISION", decision.getId(), decision.getTitle(), null);
        }
        if ("communities".equals(kind)) {
            CommunityInvitation invitation = communityInvitations.findById(invitationId)
                    .filter(i -> user.getId().equals(i.getInviteeId()) || mail.equals(i.getInviteeEmail()))
                    .orElseThrow(() -> new ResourceNotFoundException("Invitation not found"));
            requirePending(invitation.getStatus());
            Community community = communityRepository.findById(invitation.getCommunityId())
                    .orElseThrow(() -> new ResourceNotFoundException("Community not found"));
            invitation.setInviteeId(user.getId());
            invitation.setStatus(newStatus);
            communityInvitations.save(invitation);
            if (accept) {
                if (!memberRepository.existsByCommunityIdAndUserId(community.getId(), user.getId())) {
                    memberRepository.save(new CommunityMember(community.getId(), user.getId(), CommunityRole.MEMBER.name()));
                }
                notifications.notify(invitation.getInvitedBy(), NotificationType.INVITATION_ACCEPTED,
                        user.getFullName() + " joined your community",
                        "Community: \"" + community.getName() + "\"", "/communities/" + community.getId());
            }
            return toResponse(invitation, "COMMUNITY", community.getId(), community.getName(), null);
        }
        throw new BadRequestException("Invitation kind must be 'decisions' or 'communities'");
    }

    // ------------------------------------------------------------------ helpers

    private static void requirePending(String status) {
        if (!PENDING.equals(status)) {
            throw new BadRequestException("This invitation was already answered");
        }
    }

    private static String normalize(String email) {
        return email.trim().toLowerCase();
    }

    private Map<String, String> names(List<String> userIds) {
        Map<String, String> names = new HashMap<>();
        userRepository.findAllById(userIds.stream().distinct().toList())
                .forEach(u -> names.put(u.getId(), u.getFullName()));
        return names;
    }

    private static InvitationResponse toResponse(DecisionInvitation i, String kind, String targetId, String title, String inviterName) {
        return new InvitationResponse(i.getId(), kind, targetId, title, i.getInvitedBy(), inviterName,
                i.getInviteeEmail(), i.getStatus(), i.getCreatedAt());
    }

    private static InvitationResponse toResponse(CommunityInvitation i, String kind, String targetId, String title, String inviterName) {
        return new InvitationResponse(i.getId(), kind, targetId, title, i.getInvitedBy(), inviterName,
                i.getInviteeEmail(), i.getStatus(), i.getCreatedAt());
    }
}
