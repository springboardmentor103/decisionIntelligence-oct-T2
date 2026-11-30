package com.decisionhub.dto;

import java.time.LocalDate;
import java.util.List;

/** Response shapes for the analytics APIs. */
public final class AnalyticsDtos {

    private AnalyticsDtos() {
    }

    public record NamedCount(String name, long count) {
    }

    public record DayCount(LocalDate date, long count) {
    }

    public record MyAnalytics(
            long decisionsTotal,
            List<NamedCount> decisionsByStatus,
            List<NamedCount> decisionsByCategory,
            long pollsCreated,
            long pollsVoted,
            long commentsPosted,
            long savedDecisions,
            long unreadNotifications,
            List<DayCount> activityLast14Days) {
    }

    public record PollSummary(String pollId, String question, String status, long voters, String leadingOption) {
    }

    public record DecisionAnalytics(
            String decisionId,
            String title,
            String status,
            int optionCount,
            long pollCount,
            long openPolls,
            long totalVotersAcrossPolls,
            long commentCount,
            long replyCount,
            long commenterCount,
            long likeCount,
            long savedCount,
            List<PollSummary> polls,
            List<DayCount> commentsLast14Days) {
    }

    public record CommunityAnalytics(
            String communityId,
            String name,
            long memberCount,
            List<NamedCount> membersByRole,
            long decisionCount,
            List<NamedCount> decisionsByStatus,
            long pollCount,
            long commentCount,
            List<NamedCount> mostDiscussedDecisions) {
    }

    public record PlatformAnalytics(
            long totalUsers,
            long newUsersLast7Days,
            long totalCommunities,
            long totalDecisions,
            List<NamedCount> decisionsByStatus,
            List<NamedCount> decisionsByCategory,
            long totalPolls,
            long totalVotesCast,
            long totalComments,
            long openReports,
            List<DayCount> signupsLast14Days) {
    }
}
