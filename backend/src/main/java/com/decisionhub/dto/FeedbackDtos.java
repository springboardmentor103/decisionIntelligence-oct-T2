package com.decisionhub.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class FeedbackDtos {
    private FeedbackDtos() {
    }

    public record CreateFeedbackRequest(
            @Min(value = 1, message = "Rating must be 1 to 5") @Max(value = 5, message = "Rating must be 1 to 5") int rating,
            @NotBlank(message = "Category is required") String category,
            @NotBlank(message = "Message is required") @Size(max = 2000, message = "Message is too long") String message) {
    }

    public record UpdateFeedbackRequest(
            @NotBlank(message = "Status is required") String status,
            @Size(max = 1000, message = "Note is too long") String adminNote) {
    }

    public record FeedbackResponse(String id, String userId, String userName, int rating, String category,
                                   String message, String status, String adminNote, LocalDateTime createdAt) {
    }

    public record FeedbackSummary(long total, double averageRating, java.util.List<FeedbackResponse> items) {
    }
}
