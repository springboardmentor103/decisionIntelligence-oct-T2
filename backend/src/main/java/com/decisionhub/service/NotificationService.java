package com.decisionhub.service;

import com.decisionhub.dto.NotificationDtos.NotificationResponse;
import com.decisionhub.entity.CommunityMember;
import com.decisionhub.entity.Decision;
import com.decisionhub.entity.Notification;
import com.decisionhub.entity.PollParticipation;
import com.decisionhub.entity.SavedDecision;
import com.decisionhub.entity.User;
import com.decisionhub.enums.NotificationType;
import com.decisionhub.enums.Visibility;
import com.decisionhub.exception.ResourceNotFoundException;
import com.decisionhub.repository.CommunityMemberRepository;
import com.decisionhub.repository.NotificationRepository;
import com.decisionhub.repository.PollParticipationRepository;
import com.decisionhub.repository.SavedDecisionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * Creates notifications for other services and lets a user read, mark and delete their own.
 * Other services call notify(...); this class never calls them back, so there are no circular dependencies.
 */
@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final SavedDecisionRepository savedRepository;
    private final CommunityMemberRepository memberRepository;
    private final PollParticipationRepository participationRepository;
    private final CurrentUserService currentUser;

    public NotificationService(NotificationRepository notificationRepository,
                               SavedDecisionRepository savedRepository,
                               CommunityMemberRepository memberRepository,
                               PollParticipationRepository participationRepository,
                               CurrentUserService currentUser) {
        this.notificationRepository = notificationRepository;
        this.savedRepository = savedRepository;
        this.memberRepository = memberRepository;
        this.participationRepository = participationRepository;
        this.currentUser = currentUser;
    }

    // ------------------------------------------------------------------ creating (used by other services)

    @Transactional
    public void notify(String userId, NotificationType type, String title, String message, String link) {
        if (userId == null) {
            return;
        }
        Notification notification = new Notification();
        notification.setUserId(userId);
        notification.setNotificationType(type.name());
        notification.setTitle(cut(title, 200));
        notification.setMessage(cut(message, 500));
        notification.setLink(cut(link, 300));
        notification.setSeen(false);
        notificationRepository.save(notification);
    }

    /** Sends the same notification to many users, skipping the person who caused it. */
    @Transactional
    public void notifyAll(Collection<String> userIds, String exceptUserId,
                          NotificationType type, String title, String message, String link) {
        for (String userId : userIds) {
            if (!userId.equals(exceptUserId)) {
                notify(userId, type, title, message, link);
            }
        }
    }

    /** People who follow a decision: the owner, everyone who saved it, and the members of its community. */
    @Transactional(readOnly = true)
    public Set<String> followersOf(Decision decision) {
        Set<String> ids = new LinkedHashSet<>();
        ids.add(decision.getOwnerId());
        for (SavedDecision saved : savedRepository.findByDecisionId(decision.getId())) {
            ids.add(saved.getUserId());
        }
        if (Visibility.COMMUNITY.name().equals(decision.getVisibility()) && decision.getCommunityId() != null) {
            for (CommunityMember member : memberRepository.findByCommunityId(decision.getCommunityId())) {
                ids.add(member.getUserId());
            }
        }
        return ids;
    }

    /** People who have already voted in a poll. */
    @Transactional(readOnly = true)
    public Set<String> votersOf(String pollId) {
        Set<String> ids = new LinkedHashSet<>();
        for (PollParticipation participation : participationRepository.findByPollId(pollId)) {
            ids.add(participation.getUserId());
        }
        return ids;
    }

    /** True when this exact reminder was already sent, so reminders are never repeated. */
    @Transactional(readOnly = true)
    public boolean alreadySent(String userId, NotificationType type, String link) {
        return notificationRepository.existsByUserIdAndNotificationTypeAndLink(userId, type.name(), link);
    }

    // ------------------------------------------------------------------ reading (my own notifications)

    @Transactional(readOnly = true)
    public List<NotificationResponse> list(String email, boolean unreadOnly) {
        User user = currentUser.require(email);
        List<Notification> items = unreadOnly
                ? notificationRepository.findTop100ByUserIdAndSeenFalseOrderByCreatedAtDesc(user.getId())
                : notificationRepository.findTop100ByUserIdOrderByCreatedAtDesc(user.getId());
        return items.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public long unreadCount(String email) {
        User user = currentUser.require(email);
        return notificationRepository.countByUserIdAndSeenFalse(user.getId());
    }

    @Transactional
    public NotificationResponse markRead(String email, String notificationId) {
        Notification notification = findMine(email, notificationId);
        notification.setSeen(true);
        return toResponse(notificationRepository.save(notification));
    }

    @Transactional
    public int markAllRead(String email) {
        User user = currentUser.require(email);
        List<Notification> unread = notificationRepository.findByUserIdAndSeenFalse(user.getId());
        for (Notification notification : unread) {
            notification.setSeen(true);
        }
        notificationRepository.saveAll(unread);
        return unread.size();
    }

    @Transactional
    public void delete(String email, String notificationId) {
        notificationRepository.delete(findMine(email, notificationId));
    }

    // ------------------------------------------------------------------ private

    private Notification findMine(String email, String notificationId) {
        User user = currentUser.require(email);
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        if (!notification.getUserId().equals(user.getId())) {
            // Pretend it does not exist so other people's notification ids cannot be probed.
            throw new ResourceNotFoundException("Notification not found");
        }
        return notification;
    }

    private NotificationResponse toResponse(Notification n) {
        return new NotificationResponse(n.getId(), n.getNotificationType(), n.getTitle(), n.getMessage(),
                n.getLink(), n.isSeen(), n.getCreatedAt());
    }

    private static String cut(String text, int max) {
        if (text == null) {
            return null;
        }
        return text.length() <= max ? text : text.substring(0, max - 1) + "…";
    }
}
