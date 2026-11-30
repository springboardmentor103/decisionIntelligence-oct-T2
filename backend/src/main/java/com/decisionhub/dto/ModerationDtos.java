package com.decisionhub.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;
import java.util.List;

/** Request and response shapes for reporting, moderation, member management and admin tools. */
public final class ModerationDtos {

    private ModerationDtos() {
    }

    public record ReportCommentRequest(
            @NotBlank(message = "Please tell us why you are reporting this comment")
            @Size(max = 300, message = "Reason must be at most 300 characters")
            String reason) {
    }

    /** action is REMOVE_COMMENT or DISMISS. */
    public record ResolveReportRequest(
            @NotBlank(message = "action is required (REMOVE_COMMENT or DISMISS)") String action) {
    }

    public record ReportResponse(
            String id,
            String commentId,
            String commentContent,
            String commentAuthorId,
            String commentAuthorName,
            boolean commentRemoved,
            String decisionId,
            String decisionTitle,
            String reporterId,
            String reporterName,
            String reason,
            String status,
            String resolvedBy,
            LocalDateTime createdAt,
            LocalDateTime updatedAt) {
    }

    public record AuditLogResponse(
            String id,
            String actorId,
            String actorName,
            String action,
            String entityType,
            String entityId,
            String details,
            LocalDateTime createdAt) {
    }

    public record ChangeMemberRoleRequest(
            @NotBlank(message = "role is required (ADMIN, MODERATOR or MEMBER)") String role) {
    }

    public record ChangeUserRoleRequest(
            @NotBlank(message = "role is required (USER, MODERATOR or ADMIN)") String role) {
    }

    public record AdminUserResponse(
            String id,
            String email,
            String fullName,
            String authProvider,
            List<String> roles,
            LocalDateTime createdAt) {
    }
}
