package com.decisionhub.service;

import com.decisionhub.entity.Decision;
import com.decisionhub.entity.Poll;
import com.decisionhub.enums.DecisionStatus;
import com.decisionhub.enums.NotificationType;
import com.decisionhub.repository.DecisionRepository;
import com.decisionhub.repository.PollRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Set;

/**
 * Reminds followers who have not voted yet when a poll is about to close (within 24 hours).
 * Runs by itself every hour, and an admin can also trigger it from the API for testing.
 */
@Service
public class VotingReminderService {

    private static final Logger log = LoggerFactory.getLogger(VotingReminderService.class);
    private static final long REMIND_HOURS_BEFORE_CLOSE = 24;

    private final PollRepository pollRepository;
    private final DecisionRepository decisionRepository;
    private final NotificationService notifications;

    public VotingReminderService(PollRepository pollRepository,
                                 DecisionRepository decisionRepository,
                                 NotificationService notifications) {
        this.pollRepository = pollRepository;
        this.decisionRepository = decisionRepository;
        this.notifications = notifications;
    }

    /** Every hour, starting one minute after the server starts. */
    @Scheduled(fixedRate = 3_600_000L, initialDelay = 60_000L)
    public void scheduledRun() {
        int sent = sendReminders();
        if (sent > 0) {
            log.info("Sent {} voting reminder(s)", sent);
        }
    }

    @Transactional
    public int sendReminders() {
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
        List<Poll> closingSoon = pollRepository.findByStatusAndClosesAtBetween(
                "OPEN", now, now.plusHours(REMIND_HOURS_BEFORE_CLOSE));
        int sent = 0;
        for (Poll poll : closingSoon) {
            Decision decision = decisionRepository.findById(poll.getDecisionId()).orElse(null);
            if (decision == null || !DecisionStatus.ACTIVE.name().equals(decision.getStatus())) {
                continue;
            }
            Set<String> voters = notifications.votersOf(poll.getId());
            String link = "/decisions/" + decision.getId() + "?poll=" + poll.getId();
            for (String userId : notifications.followersOf(decision)) {
                if (voters.contains(userId) || notifications.alreadySent(userId, NotificationType.VOTING_REMINDER, link)) {
                    continue;
                }
                notifications.notify(userId, NotificationType.VOTING_REMINDER,
                        "Poll closing soon",
                        "\"" + poll.getQuestion() + "\" closes soon. Cast your vote on \"" + decision.getTitle() + "\".",
                        link);
                sent++;
            }
        }
        return sent;
    }
}
