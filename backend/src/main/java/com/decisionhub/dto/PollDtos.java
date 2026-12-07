package com.decisionhub.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;
import java.util.List;

/** Request and response shapes for polls, votes and results. */
public final class PollDtos {

    private PollDtos() {
    }

    public record CreatePollRequest(
            @NotBlank(message = "Question is required")
            @Size(max = 300, message = "Question must be at most 300 characters")
            String question,
            @NotBlank(message = "pollType is required (SINGLE_CHOICE, MULTIPLE_CHOICE or RATING)") String pollType,
            Boolean anonymous,
            Boolean allowVoteChange,
            Integer maxChoices,
            LocalDateTime closesAt,
            List<String> optionLabels) {
    }

    public record PollOptionResponse(String id, String label, String decisionOptionId) {
    }

    public record PollResponse(
            String id,
            String decisionId,
            String question,
            String pollType,
            boolean anonymous,
            boolean allowVoteChange,
            Integer maxChoices,
            LocalDateTime closesAt,
            LocalDateTime closedAt,
            String status,
            List<PollOptionResponse> options,
            long totalVoters,
            boolean hasVoted,
            String createdBy,
            LocalDateTime createdAt) {
    }

    public record RatingItem(
            @NotBlank(message = "optionId is required") String optionId,
            @NotNull(message = "rating is required")
            @Min(value = 1, message = "Rating must be between 1 and 5")
            @Max(value = 5, message = "Rating must be between 1 and 5")
            Integer rating) {
    }

    /** Single or multiple choice polls use `optionIds`. Rating polls use `ratings`. */
    public record VoteRequest(List<String> optionIds, @Valid List<RatingItem> ratings) {
    }

    public record OptionResult(
            String optionId,
            String label,
            long voteCount,
            Double percentage,
            Double averageRating) {
    }

    public record MyChoice(String optionId, Integer rating) {
    }

    public record ResultsResponse(
            String pollId,
            String question,
            String pollType,
            String status,
            boolean anonymous,
            long totalVoters,
            long totalVotes,
            List<OptionResult> options,
            List<String> leadingOptionIds,
            boolean hasVoted,
            List<MyChoice> myChoices) {
    }

    /** A poll plus the title of the decision it belongs to (for the "all polls" page). */
    public record PollOverviewItem(PollResponse poll, String decisionTitle) {
    }
}
