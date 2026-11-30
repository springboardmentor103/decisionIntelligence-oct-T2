package com.decisionhub.controller;

import com.decisionhub.dto.ApiResponse;
import com.decisionhub.dto.NotificationDtos.NotificationResponse;
import com.decisionhub.dto.NotificationDtos.ReminderRunResponse;
import com.decisionhub.dto.NotificationDtos.UnreadCountResponse;
import com.decisionhub.service.NotificationService;
import com.decisionhub.service.VotingReminderService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** My notifications: list, unread count, mark as read, delete. */
@RestController
@RequestMapping("/api")
public class NotificationController {

    private final NotificationService notificationService;
    private final VotingReminderService reminderService;

    public NotificationController(NotificationService notificationService, VotingReminderService reminderService) {
        this.notificationService = notificationService;
        this.reminderService = reminderService;
    }

    @GetMapping("/notifications")
    public ApiResponse<List<NotificationResponse>> list(Authentication authentication,
                                                        @RequestParam(defaultValue = "false") boolean unreadOnly) {
        return ApiResponse.ok(notificationService.list(authentication.getName(), unreadOnly));
    }

    @GetMapping("/notifications/unread-count")
    public ApiResponse<UnreadCountResponse> unreadCount(Authentication authentication) {
        return ApiResponse.ok(new UnreadCountResponse(notificationService.unreadCount(authentication.getName())));
    }

    @PatchMapping("/notifications/{id}/read")
    public ApiResponse<NotificationResponse> markRead(Authentication authentication, @PathVariable String id) {
        return ApiResponse.ok("Marked as read", notificationService.markRead(authentication.getName(), id));
    }

    @PatchMapping("/notifications/read-all")
    public ApiResponse<UnreadCountResponse> markAllRead(Authentication authentication) {
        notificationService.markAllRead(authentication.getName());
        return ApiResponse.ok("All notifications marked as read", new UnreadCountResponse(0));
    }

    @DeleteMapping("/notifications/{id}")
    public ApiResponse<Void> delete(Authentication authentication, @PathVariable String id) {
        notificationService.delete(authentication.getName(), id);
        return ApiResponse.ok("Notification deleted", null);
    }

    /** Runs the voting-reminder job right now (admin only, handy for testing). */
    @PostMapping("/admin/notifications/run-reminders")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<ReminderRunResponse> runReminders() {
        return ApiResponse.ok("Reminders sent", new ReminderRunResponse(reminderService.sendReminders()));
    }
}
