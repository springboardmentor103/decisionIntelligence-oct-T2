package com.decisionhub.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/** Request and response shapes for decisions and their options. */
public final class DecisionDtos {

    private DecisionDtos() {
    }

    public record OptionRequest(
            @NotBlank(message = "Option name is required")
            @Size(max = 200, message = "Option name must be at most 200 characters")
            String name,
            @Size(max = 5000, message = "Description is too long") String description,
            @Size(max = 500, message = "Image URL is too long") String imageUrl,
            @PositiveOrZero(message = "Estimated cost cannot be negative") BigDecimal estimatedCost,
            @Size(max = 5000, message = "Benefits text is too long") String benefits,
            @Size(max = 5000, message = "Risks text is too long") String risks,
            @Size(max = 100, message = "Time required must be at most 100 characters") String timeRequired,
            @Size(max = 255, message = "Convenience must be at most 255 characters") String convenience,
            @Size(max = 5000, message = "Notes are too long") String notes) {
    }

    public record OptionResponse(
            String id,
            String name,
            String description,
            String imageUrl,
            BigDecimal estimatedCost,
            String benefits,
            String risks,
            String timeRequired,
            String convenience,
            String notes,
            int displayOrder) {
    }

    public record CreateDecisionRequest(
            @NotBlank(message = "Title is required")
            @Size(max = 200, message = "Title must be at most 200 characters")
            String title,
            @Size(max = 5000, message = "Description is too long") String description,
            @NotBlank(message = "Category is required") String category,
            @Size(max = 30, message = "Decision type must be at most 30 characters") String decisionType,
            String visibility,
            LocalDateTime deadline,
            @Size(max = 500, message = "Cover image URL is too long") String coverImageUrl,
            @Size(max = 500, message = "Tags must be at most 500 characters") String tags,
            String communityId,
            @Valid List<OptionRequest> options) {
    }

    /** All fields are optional. A null field is left unchanged. */
    public record UpdateDecisionRequest(
            @Size(max = 200, message = "Title must be at most 200 characters") String title,
            @Size(max = 5000, message = "Description is too long") String description,
            String category,
            @Size(max = 30, message = "Decision type must be at most 30 characters") String decisionType,
            String visibility,
            LocalDateTime deadline,
            @Size(max = 500, message = "Cover image URL is too long") String coverImageUrl,
            @Size(max = 500, message = "Tags must be at most 500 characters") String tags,
            String communityId) {
    }

    public record StatusRequest(@NotBlank(message = "Status is required") String status) {
    }

    /** `options` is filled only when a single decision is requested. */
    public record DecisionResponse(
            String id,
            String title,
            String description,
            String category,
            String decisionType,
            String visibility,
            String status,
            LocalDateTime deadline,
            String coverImageUrl,
            String tags,
            String communityId,
            String ownerId,
            String ownerName,
            boolean owner,
            boolean saved,
            int optionCount,
            List<OptionResponse> options,
            LocalDateTime createdAt,
            LocalDateTime updatedAt) {
    }
}
