package com.decisionhub.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

import java.time.LocalDateTime;

/** Invitations to vote on a decision or to join a community. */
public final class InvitationDtos {

    private InvitationDtos() {
    }

    public record InviteRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Email format is invalid")
            String email) {
    }

    /** kind is DECISION or COMMUNITY; targetId/targetTitle describe what the person is invited to. */
    public record InvitationResponse(
            String id,
            String kind,
            String targetId,
            String targetTitle,
            String invitedById,
            String invitedByName,
            String inviteeEmail,
            String status,
            LocalDateTime createdAt) {
    }
}
