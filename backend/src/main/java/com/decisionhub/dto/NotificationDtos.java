package com.decisionhub.dto;

import java.time.LocalDateTime;

/** Response shapes for notifications. */
public final class NotificationDtos {

    private NotificationDtos() {
    }

    public record NotificationResponse(
            String id,
            String type,
            String title,
            String message,
            String link,
            boolean read,
            LocalDateTime createdAt) {
    }

    public record UnreadCountResponse(long unread) {
    }

    public record ReminderRunResponse(int remindersSent) {
    }
}
