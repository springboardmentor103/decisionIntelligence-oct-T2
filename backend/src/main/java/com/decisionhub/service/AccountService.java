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
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Voting history and account deactivation for the logged-in user. */
@Service
public class AccountService {

    private final PollParticipationRepository participations;
    private final PollRepository polls;
    private final DecisionRepository decisions;
    private final UserRepository users;
    private final RefreshTokenRepository refreshTokens;
    private final PasswordEncoder passwordEncoder;
    private final CurrentUserService currentUser;

    public AccountService(PollParticipationRepository participations, PollRepository polls, DecisionRepository decisions,
                          UserRepository users, RefreshTokenRepository refreshTokens, PasswordEncoder passwordEncoder,
                          CurrentUserService currentUser) {
        this.participations = participations;
        this.polls = polls;
        this.decisions = decisions;
        this.users = users;
        this.refreshTokens = refreshTokens;
        this.passwordEncoder = passwordEncoder;
        this.currentUser = currentUser;
    }

    /** Every poll the user has voted in, newest first. Shows which poll, not which option (votes stay private). */
    @Transactional(readOnly = true)
    public List<VotingHistoryItem> votingHistory(String email) {
        User user = currentUser.require(email);
        List<PollParticipation> mine = participations.findByUserId(user.getId());
        Map<String, Poll> pollMap = new HashMap<>();
        polls.findAllById(mine.stream().map(PollParticipation::getPollId).distinct().toList())
                .forEach(p -> pollMap.put(p.getId(), p));
        Map<String, Decision> decisionMap = new HashMap<>();
        decisions.findAllById(pollMap.values().stream().map(Poll::getDecisionId).distinct().toList())
                .forEach(d -> decisionMap.put(d.getId(), d));

        return mine.stream()
                .filter(p -> pollMap.containsKey(p.getPollId()))
                .map(p -> {
                    Poll poll = pollMap.get(p.getPollId());
                    Decision d = decisionMap.get(poll.getDecisionId());
                    return new VotingHistoryItem(poll.getId(), poll.getQuestion(), poll.getStatus(), poll.getDecisionId(),
                            d == null ? null : d.getTitle(), p.getCreatedAt());
                })
                .sorted(Comparator.comparing(VotingHistoryItem::votedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    /** Disables the account (data is kept) and logs out every device. */
    @Transactional
    public void deactivate(String email, DeactivateAccountRequest request) {
        User user = currentUser.require(email);
        if (!"DELETE".equals(request.confirmation().trim())) {
            throw new BadRequestException("Type DELETE to confirm");
        }
        String hash = user.getPasswordHash();
        if (hash != null && !hash.isBlank()) {
            if (request.password() == null || !passwordEncoder.matches(request.password(), hash)) {
                throw new BadRequestException("Password is incorrect");
            }
        }
        user.setEnabled(false);
        users.save(user);
        refreshTokens.revokeAllForUser(user.getId());
    }
}
