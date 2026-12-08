package com.decisionhub.service;

import com.decisionhub.dto.InvitationDtos.InvitationResponse;
import com.decisionhub.entity.Community;
import com.decisionhub.entity.CommunityInvitation;
import com.decisionhub.entity.CommunityMember;
import com.decisionhub.entity.Decision;
import com.decisionhub.entity.DecisionInvitation;
import com.decisionhub.entity.User;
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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;

import java.util.Optional;

import static com.decisionhub.support.TestEntities.community;
import static com.decisionhub.support.TestEntities.decision;
import static com.decisionhub.support.TestEntities.user;
import static com.decisionhub.support.TestEntities.withId;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class InvitationServiceTest {

    private DecisionInvitationRepository decisionInvitations;
    private CommunityInvitationRepository communityInvitations;
    private DecisionRepository decisionRepository;
    private CommunityRepository communityRepository;
    private CommunityMemberRepository memberRepository;
    private UserRepository userRepository;
    private DecisionAccessService access;
    private RoleAccessService roles;
    private NotificationService notifications;
    private MailService mailService;
    private InvitationService service;
    private User owner;
    private User guest;

    @BeforeEach
    void setUp() {
        decisionInvitations = mock(DecisionInvitationRepository.class);
        communityInvitations = mock(CommunityInvitationRepository.class);
        decisionRepository = mock(DecisionRepository.class);
        communityRepository = mock(CommunityRepository.class);
        memberRepository = mock(CommunityMemberRepository.class);
        userRepository = mock(UserRepository.class);
        access = mock(DecisionAccessService.class);
        roles = mock(RoleAccessService.class);
        CurrentUserService currentUser = mock(CurrentUserService.class);
        notifications = mock(NotificationService.class);
        mailService = mock(MailService.class);
        service = new InvitationService(decisionInvitations, communityInvitations, decisionRepository, communityRepository,
                memberRepository, userRepository, access, roles, currentUser, notifications, mailService, "http://localhost:5173/");

        owner = user("u1", "owner@example.com", "Owner");
        guest = user("u2", "guest@example.com", "Guest");
        when(currentUser.require("owner@example.com")).thenReturn(owner);
        when(currentUser.require("guest@example.com")).thenReturn(guest);
        when(decisionInvitations.save(any(DecisionInvitation.class))).thenAnswer(inv -> inv.getArgument(0));
        when(communityInvitations.save(any(CommunityInvitation.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    // ---------------------------------------------------------------- decisions

    @Test
    void inviteToDecisionNotifiesRegisteredPersonAndSendsEmail() {
        Decision d = decision("d1", "u1", "Laptop");
        when(access.getOwned("d1", owner)).thenReturn(d);
        when(decisionInvitations.findByDecisionIdAndInviteeEmail("d1", "guest@example.com")).thenReturn(Optional.empty());
        when(userRepository.findByEmail("guest@example.com")).thenReturn(Optional.of(guest));

        InvitationResponse response = service.inviteToDecision("owner@example.com", "d1", "  Guest@Example.com ");

        assertEquals("PENDING", response.status());
        assertEquals("guest@example.com", response.inviteeEmail());
        assertEquals("DECISION", response.kind());
        verify(notifications).notify(eq("u2"), eq(NotificationType.DECISION_INVITATION), anyString(), anyString(), eq("/decisions/d1"));
        verify(mailService).sendInvitation(eq("guest@example.com"), eq("Owner"), anyString(), eq("http://localhost:5173/decisions/d1"));
    }

    @Test
    void inviteToDecisionForPersonWithoutAccountStillWorksWithoutNotification() {
        when(access.getOwned("d1", owner)).thenReturn(decision("d1", "u1", "Laptop"));
        when(decisionInvitations.findByDecisionIdAndInviteeEmail(anyString(), anyString())).thenReturn(Optional.empty());
        when(userRepository.findByEmail("new@example.com")).thenReturn(Optional.empty());

        InvitationResponse response = service.inviteToDecision("owner@example.com", "d1", "new@example.com");

        assertEquals("PENDING", response.status());
        verify(notifications, never()).notify(anyString(), any(), anyString(), anyString(), anyString());
        verify(mailService).sendInvitation(eq("new@example.com"), anyString(), anyString(), anyString());
    }

    @Test
    void cannotInviteYourself() {
        when(access.getOwned("d1", owner)).thenReturn(decision("d1", "u1", "Laptop"));
        assertThrows(BadRequestException.class, () -> service.inviteToDecision("owner@example.com", "d1", "OWNER@example.com"));
        verify(decisionInvitations, never()).save(any());
    }

    @Test
    void cannotInviteTheSamePersonTwice() {
        when(access.getOwned("d1", owner)).thenReturn(decision("d1", "u1", "Laptop"));
        when(decisionInvitations.findByDecisionIdAndInviteeEmail("d1", "guest@example.com"))
                .thenReturn(Optional.of(new DecisionInvitation()));
        assertThrows(ConflictException.class, () -> service.inviteToDecision("owner@example.com", "d1", "guest@example.com"));
    }

    @Test
    void acceptingDecisionInvitationMarksItAcceptedAndNotifiesOwner() {
        DecisionInvitation invitation = decisionInvitation("i1", "d1", "guest@example.com", "PENDING");
        when(decisionInvitations.findById("i1")).thenReturn(Optional.of(invitation));
        when(decisionRepository.findById("d1")).thenReturn(Optional.of(decision("d1", "u1", "Laptop")));

        InvitationResponse response = service.respond("guest@example.com", "decisions", "i1", true);

        assertEquals("ACCEPTED", response.status());
        assertEquals("u2", invitation.getInviteeId());
        verify(notifications).notify(eq("u1"), eq(NotificationType.INVITATION_ACCEPTED), anyString(), anyString(), eq("/decisions/d1"));
    }

    @Test
    void decliningDoesNotNotifyTheOwner() {
        DecisionInvitation invitation = decisionInvitation("i1", "d1", "guest@example.com", "PENDING");
        when(decisionInvitations.findById("i1")).thenReturn(Optional.of(invitation));
        when(decisionRepository.findById("d1")).thenReturn(Optional.of(decision("d1", "u1", "Laptop")));

        assertEquals("DECLINED", service.respond("guest@example.com", "decisions", "i1", false).status());
        verify(notifications, never()).notify(anyString(), any(), anyString(), anyString(), anyString());
    }

    @Test
    void anAlreadyAnsweredInvitationCannotBeAnsweredAgain() {
        when(decisionInvitations.findById("i1")).thenReturn(Optional.of(decisionInvitation("i1", "d1", "guest@example.com", "ACCEPTED")));
        assertThrows(BadRequestException.class, () -> service.respond("guest@example.com", "decisions", "i1", true));
    }

    @Test
    void someoneElsesInvitationLooksLikeItDoesNotExist() {
        when(decisionInvitations.findById("i1")).thenReturn(Optional.of(decisionInvitation("i1", "d1", "other@example.com", "PENDING")));
        assertThrows(ResourceNotFoundException.class, () -> service.respond("guest@example.com", "decisions", "i1", true));
    }

    @Test
    void unknownInvitationKindIsRejected() {
        assertThrows(BadRequestException.class, () -> service.respond("guest@example.com", "polls", "i1", true));
    }

    // ---------------------------------------------------------------- communities

    @Test
    void onlyCommunityManagersCanInvite() {
        Community c = community("c1", "u1", "Tech group");
        when(communityRepository.findById("c1")).thenReturn(Optional.of(c));
        when(roles.isSiteAdmin(guest)).thenReturn(false);
        when(roles.isCommunityManager("c1", "u2")).thenReturn(false);

        assertThrows(AccessDeniedException.class, () -> service.inviteToCommunity("guest@example.com", "c1", "x@example.com"));
        verify(communityInvitations, never()).save(any());
    }

    @Test
    void managerCanInviteAndInviteeGetsNotified() {
        Community c = community("c1", "u1", "Tech group");
        when(communityRepository.findById("c1")).thenReturn(Optional.of(c));
        when(roles.isCommunityManager("c1", "u1")).thenReturn(true);
        when(userRepository.findByEmail("guest@example.com")).thenReturn(Optional.of(guest));
        when(memberRepository.existsByCommunityIdAndUserId("c1", "u2")).thenReturn(false);
        when(communityInvitations.findByCommunityIdAndInviteeEmail("c1", "guest@example.com")).thenReturn(Optional.empty());

        InvitationResponse response = service.inviteToCommunity("owner@example.com", "c1", "guest@example.com");

        assertEquals("COMMUNITY", response.kind());
        assertEquals("PENDING", response.status());
        verify(notifications).notify(eq("u2"), eq(NotificationType.COMMUNITY_INVITATION), anyString(), anyString(), eq("/communities/c1"));
    }

    @Test
    void cannotInviteSomeoneWhoIsAlreadyAMember() {
        when(communityRepository.findById("c1")).thenReturn(Optional.of(community("c1", "u1", "Tech group")));
        when(roles.isCommunityManager("c1", "u1")).thenReturn(true);
        when(userRepository.findByEmail("guest@example.com")).thenReturn(Optional.of(guest));
        when(memberRepository.existsByCommunityIdAndUserId("c1", "u2")).thenReturn(true);

        assertThrows(ConflictException.class, () -> service.inviteToCommunity("owner@example.com", "c1", "guest@example.com"));
    }

    @Test
    void aDeclinedPersonCanBeInvitedAgain() {
        when(communityRepository.findById("c1")).thenReturn(Optional.of(community("c1", "u1", "Tech group")));
        when(roles.isCommunityManager("c1", "u1")).thenReturn(true);
        when(userRepository.findByEmail("guest@example.com")).thenReturn(Optional.of(guest));
        CommunityInvitation old = communityInvitation("i9", "c1", "guest@example.com", "DECLINED");
        when(communityInvitations.findByCommunityIdAndInviteeEmail("c1", "guest@example.com")).thenReturn(Optional.of(old));

        InvitationResponse response = service.inviteToCommunity("owner@example.com", "c1", "guest@example.com");

        assertEquals("PENDING", response.status());
        assertEquals("i9", response.id());
    }

    @Test
    void acceptingCommunityInvitationMakesThePersonAMember() {
        when(communityInvitations.findById("i1")).thenReturn(Optional.of(communityInvitation("i1", "c1", "guest@example.com", "PENDING")));
        when(communityRepository.findById("c1")).thenReturn(Optional.of(community("c1", "u1", "Tech group")));
        when(memberRepository.existsByCommunityIdAndUserId("c1", "u2")).thenReturn(false);

        InvitationResponse response = service.respond("guest@example.com", "communities", "i1", true);

        assertEquals("ACCEPTED", response.status());
        verify(memberRepository).save(any(CommunityMember.class));
    }

    @Test
    void decliningCommunityInvitationAddsNoMember() {
        when(communityInvitations.findById("i1")).thenReturn(Optional.of(communityInvitation("i1", "c1", "guest@example.com", "PENDING")));
        when(communityRepository.findById("c1")).thenReturn(Optional.of(community("c1", "u1", "Tech group")));

        service.respond("guest@example.com", "communities", "i1", false);

        verify(memberRepository, never()).save(any());
    }

    // ---------------------------------------------------------------- helpers

    private static DecisionInvitation decisionInvitation(String id, String decisionId, String email, String status) {
        DecisionInvitation i = withId(new DecisionInvitation(), id);
        i.setDecisionId(decisionId);
        i.setInvitedBy("u1");
        i.setInviteeEmail(email);
        i.setStatus(status);
        return i;
    }

    private static CommunityInvitation communityInvitation(String id, String communityId, String email, String status) {
        CommunityInvitation i = withId(new CommunityInvitation(), id);
        i.setCommunityId(communityId);
        i.setInvitedBy("u1");
        i.setInviteeEmail(email);
        i.setStatus(status);
        return i;
    }
}
