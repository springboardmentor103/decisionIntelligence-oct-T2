package com.decisionhub.service;

import com.decisionhub.entity.Community;
import com.decisionhub.entity.Decision;
import com.decisionhub.entity.User;
import com.decisionhub.exception.ResourceNotFoundException;
import com.decisionhub.repository.CommunityMemberRepository;
import com.decisionhub.repository.CommunityRepository;
import com.decisionhub.repository.DecisionRepository;
import com.decisionhub.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;

import java.util.List;
import java.util.Optional;

import static com.decisionhub.support.TestEntities.community;
import static com.decisionhub.support.TestEntities.decision;
import static com.decisionhub.support.TestEntities.user;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class CommunityServiceDeleteTest {

    private CommunityRepository communityRepository;
    private DecisionRepository decisionRepository;
    private RoleAccessService roles;
    private CommunityService service;
    private User creator;
    private User stranger;
    private User admin;
    private Community community;

    @BeforeEach
    void setUp() {
        communityRepository = mock(CommunityRepository.class);
        decisionRepository = mock(DecisionRepository.class);
        roles = mock(RoleAccessService.class);
        CurrentUserService currentUser = mock(CurrentUserService.class);
        service = new CommunityService(communityRepository, mock(CommunityMemberRepository.class), decisionRepository,
                mock(UserRepository.class), mock(DecisionAccessService.class), mock(DecisionService.class), currentUser, roles);

        creator = user("u1", "creator@example.com", "Creator");
        stranger = user("u2", "stranger@example.com", "Stranger");
        admin = user("u3", "admin@example.com", "Admin");
        when(currentUser.require("creator@example.com")).thenReturn(creator);
        when(currentUser.require("stranger@example.com")).thenReturn(stranger);
        when(currentUser.require("admin@example.com")).thenReturn(admin);
        when(roles.isSiteAdmin(admin)).thenReturn(true);

        community = community("c1", "u1", "Tech group");
        when(communityRepository.findById("c1")).thenReturn(Optional.of(community));
    }

    @Test
    void creatorCanDeleteAndItsDecisionsAreUnlinked() {
        Decision shared = decision("d1", "u1", "Shared");
        shared.setCommunityId("c1");
        shared.setVisibility("COMMUNITY");
        Decision publicOne = decision("d2", "u1", "Public");
        publicOne.setCommunityId("c1");
        publicOne.setVisibility("PUBLIC");
        when(decisionRepository.findByCommunityIdOrderByCreatedAtDesc("c1")).thenReturn(List.of(shared, publicOne));

        service.delete("creator@example.com", "c1");

        assertNull(shared.getCommunityId());
        assertEquals("PRIVATE", shared.getVisibility());     // community-only decisions become private
        assertNull(publicOne.getCommunityId());
        assertEquals("PUBLIC", publicOne.getVisibility());   // public ones stay public
        verify(decisionRepository).saveAll(any());
        verify(communityRepository).delete(community);
    }

    @Test
    void siteAdminCanDeleteSomeoneElsesCommunity() {
        when(decisionRepository.findByCommunityIdOrderByCreatedAtDesc("c1")).thenReturn(List.of());
        service.delete("admin@example.com", "c1");
        verify(communityRepository).delete(community);
    }

    @Test
    void otherUsersCannotDelete() {
        assertThrows(AccessDeniedException.class, () -> service.delete("stranger@example.com", "c1"));
        verify(communityRepository, never()).delete(any());
    }

    @Test
    void deletingAMissingCommunityIsNotFound() {
        when(communityRepository.findById("nope")).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> service.delete("creator@example.com", "nope"));
    }
}
