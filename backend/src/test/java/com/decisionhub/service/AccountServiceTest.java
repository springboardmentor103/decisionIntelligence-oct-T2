package com.decisionhub.service;

import com.decisionhub.dto.AccountDtos.DeactivateAccountRequest;
import com.decisionhub.dto.AccountDtos.VotingHistoryItem;
import com.decisionhub.entity.Decision;
import com.decisionhub.entity.Poll;
import com.decisionhub.entity.PollParticipation;
import com.decisionhub.entity.User;
import com.decisionhub.exception.BadRequestException;
import com.decisionhub.repository.DecisionRepository;
import com.decisionhub.repository.PollParticipationRepository;
import com.decisionhub.repository.PollRepository;
import com.decisionhub.repository.RefreshTokenRepository;
import com.decisionhub.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.util.List;

import static com.decisionhub.support.TestEntities.decision;
import static com.decisionhub.support.TestEntities.user;
import static com.decisionhub.support.TestEntities.withId;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AccountServiceTest {

    private final PasswordEncoder encoder = new BCryptPasswordEncoder(4);
    private PollParticipationRepository participations;
    private PollRepository polls;
    private DecisionRepository decisions;
    private UserRepository users;
    private RefreshTokenRepository refreshTokens;
    private AccountService service;
    private User asha;

    @BeforeEach
    void setUp() {
        participations = mock(PollParticipationRepository.class);
        polls = mock(PollRepository.class);
        decisions = mock(DecisionRepository.class);
        users = mock(UserRepository.class);
        refreshTokens = mock(RefreshTokenRepository.class);
        CurrentUserService currentUser = mock(CurrentUserService.class);
        service = new AccountService(participations, polls, decisions, users, refreshTokens, encoder, currentUser);

        asha = user("u1", "asha@example.com", "Asha");
        asha.setPasswordHash(encoder.encode("Passw0rdOk"));
        when(currentUser.require("asha@example.com")).thenReturn(asha);
    }

    @Test
    void deactivateDisablesAccountAndLogsOutEverywhere() {
        service.deactivate("asha@example.com", new DeactivateAccountRequest("DELETE", "Passw0rdOk"));

        assertFalse(asha.isEnabled());
        verify(users).save(asha);
        verify(refreshTokens).revokeAllForUser("u1");
    }

    @Test
    void deactivateNeedsTheWordDelete() {
        assertThrows(BadRequestException.class,
                () -> service.deactivate("asha@example.com", new DeactivateAccountRequest("delete me", "Passw0rdOk")));
        verify(users, never()).save(any());
    }

    @Test
    void deactivateRejectsWrongPassword() {
        BadRequestException ex = assertThrows(BadRequestException.class,
                () -> service.deactivate("asha@example.com", new DeactivateAccountRequest("DELETE", "WrongPass1")));
        assertEquals("Password is incorrect", ex.getMessage());
        verify(users, never()).save(any());
    }

    @Test
    void deactivateRejectsMissingPassword() {
        assertThrows(BadRequestException.class,
                () -> service.deactivate("asha@example.com", new DeactivateAccountRequest("DELETE", null)));
    }

    @Test
    void googleOnlyAccountNeedsNoPassword() {
        asha.setPasswordHash(null);

        service.deactivate("asha@example.com", new DeactivateAccountRequest("DELETE", null));

        assertFalse(asha.isEnabled());
        verify(refreshTokens).revokeAllForUser("u1");
    }

    @Test
    void votingHistoryIsNewestFirstAndSkipsMissingPolls() {
        PollParticipation older = participation("p1", LocalDateTime.of(2026, 1, 1, 10, 0));
        PollParticipation newer = participation("p2", LocalDateTime.of(2026, 2, 1, 10, 0));
        PollParticipation orphan = participation("gone", LocalDateTime.of(2026, 3, 1, 10, 0));
        when(participations.findByUserId("u1")).thenReturn(List.of(older, newer, orphan));
        when(polls.findAllById(any())).thenReturn(List.of(poll("p1", "d1", "Q one"), poll("p2", "d1", "Q two")));
        Decision d = decision("d1", "u2", "Laptop choice");
        when(decisions.findAllById(any())).thenReturn(List.of(d));

        List<VotingHistoryItem> history = service.votingHistory("asha@example.com");

        assertEquals(2, history.size());
        assertEquals("Q two", history.get(0).pollQuestion());
        assertEquals("Q one", history.get(1).pollQuestion());
        assertEquals("Laptop choice", history.get(0).decisionTitle());
    }

    private static PollParticipation participation(String pollId, LocalDateTime at) {
        PollParticipation p = new PollParticipation();
        p.setPollId(pollId);
        p.setUserId("u1");
        ReflectionTestUtils.setField(p, "createdAt", at);
        return p;
    }

    private static Poll poll(String id, String decisionId, String question) {
        Poll p = new Poll();
        withId(p, id);
        p.setDecisionId(decisionId);
        p.setQuestion(question);
        p.setStatus("ACTIVE");
        return p;
    }
}
