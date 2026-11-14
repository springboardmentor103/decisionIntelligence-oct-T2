package com.decisionhub.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

/** Request and response shapes for communities. */
public final class CommunityDtos {

    private CommunityDtos() {
    }

    public record CreateCommunityRequest(
            @NotBlank(message = "Name is required")
            @Size(max = 150, message = "Name must be at most 150 characters")
            String name,
            @Size(max = 5000, message = "Description is too long") String description,
            @NotBlank(message = "Category is required") String category,
            Boolean privateCommunity) {
    }

    /** `myRole` is null when the viewer is not a member. */
    public record CommunityResponse(
            String id,
            String name,
            String description,
            String category,
            boolean privateCommunity,
            long memberCount,
            String myRole,
            String creatorId,
            String creatorName,
            LocalDateTime createdAt) {
    }

    public record MemberResponse(String userId, String fullName, String role, LocalDateTime joinedAt) {
    }
}
