package com.decisionhub.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

/** Request and response shapes for criteria, scores, pros/cons and the ranking. */
public final class ComparisonDtos {

    private ComparisonDtos() {
    }

    public record CriterionRequest(
            @NotBlank(message = "Criterion name is required")
            @Size(max = 100, message = "Criterion name must be at most 100 characters")
            String name,
            @Min(value = 1, message = "Weight must be between 1 and 10")
            @Max(value = 10, message = "Weight must be between 1 and 10")
            Integer weight,
            String criterionType) {
    }

    public record CriterionResponse(String id, String name, String criterionType, int weight, int displayOrder) {
    }

    public record ScoreItem(
            @NotBlank(message = "criterionId is required") String criterionId,
            @NotNull(message = "score is required")
            @Min(value = 1, message = "Score must be between 1 and 10")
            @Max(value = 10, message = "Score must be between 1 and 10")
            Integer score) {
    }

    public record ScoresRequest(@NotEmpty(message = "Send at least one score") @Valid List<ScoreItem> scores) {
    }

    public record ProConRequest(
            @NotBlank(message = "kind is required (PRO or CON)") String kind,
            @NotBlank(message = "content is required")
            @Size(max = 500, message = "Content must be at most 500 characters")
            String content) {
    }

    public record ProConResponse(String id, String kind, String content) {
    }

    public record ScoreView(String criterionId, String criterionName, int weight, int score) {
    }

    public record OptionComparison(
            String optionId,
            String name,
            BigDecimal estimatedCost,
            List<ScoreView> scores,
            List<ProConResponse> pros,
            List<ProConResponse> cons,
            int totalScore,
            int maxScore,
            double scorePercent,
            int scoredCriteria,
            int rank) {
    }

    /** `winnerOptionId` is null when no option is scored yet or when the top spot is tied. */
    public record ComparisonResponse(
            String decisionId,
            String title,
            List<CriterionResponse> criteria,
            List<OptionComparison> options,
            String winnerOptionId) {
    }
}
