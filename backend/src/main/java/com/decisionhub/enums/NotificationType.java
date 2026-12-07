package com.decisionhub.enums;

/** Every kind of notification the system can create. Stored as text in notifications.notification_type. */
public enum NotificationType {
    COMMENT_ON_DECISION,
    COMMENT_REPLY,
    COMMENT_LIKED,
    COMMENT_REMOVED,
    COMMENT_REPORTED,
    REPORT_RESOLVED,
    POLL_CREATED,
    POLL_CLOSED,
    VOTING_REMINDER,
    DECISION_STATUS,
    ROLE_CHANGED,
    MEMBER_REMOVED,
    DECISION_INVITATION,
    COMMUNITY_INVITATION,
    INVITATION_ACCEPTED
}
