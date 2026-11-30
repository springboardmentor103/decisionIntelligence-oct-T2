package com.decisionhub.service;

import com.decisionhub.dto.AnalyticsDtos.CommunityAnalytics;
import com.decisionhub.dto.AnalyticsDtos.DayCount;
import com.decisionhub.dto.AnalyticsDtos.DecisionAnalytics;
import com.decisionhub.dto.AnalyticsDtos.MyAnalytics;
import com.decisionhub.dto.AnalyticsDtos.NamedCount;
import com.decisionhub.dto.AnalyticsDtos.PlatformAnalytics;
import com.decisionhub.dto.AnalyticsDtos.PollSummary;
import com.decisionhub.entity.Comment;
import com.decisionhub.entity.Community;
import com.decisionhub.entity.CommunityMember;
import com.decisionhub.entity.Decision;
import com.decisionhub.entity.Poll;
import com.decisionhub.entity.PollOption;
import com.decisionhub.entity.User;
import com.decisionhub.entity.Vote;
import com.decisionhub.enums.ReportStatus;
import com.decisionhub.exception.ResourceNotFoundException;
import com.decisionhub.repository.CommentLikeRepository;
import com.decisionhub.repository.CommentReportRepository;
import com.decisionhub.repository.CommentRepository;
import com.decisionhub.repository.CommunityMemberRepository;
import com.decisionhub.repository.CommunityRepository;
import com.decisionhub.repository.DecisionOptionRepository;
import com.decisionhub.repository.DecisionRepository;
import com.decisionhub.repository.NotificationRepository;
import com.decisionhub.repository.PollOptionRepository;
import com.decisionhub.repository.PollParticipationRepository;
import com.decisionhub.repository.PollRepository;
import com.decisionhub.repository.SavedDecisionRepository;
import com.decisionhub.repository.UserRepository;
import com.decisionhub.repository.VoteRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Read-only numbers for dashboards: my activity, one decision, one community, and the whole platform. */
@Service
public class AnalyticsService {

    private static final int DAYS = 14;

    private final DecisionRepository decisionRepository;
    private final DecisionOptionRepository decisionOptionRepository;
    private final PollRepository pollRepository;
    private final PollOptionRepository pollOptionRepository;
    private final PollParticipationRepository participationRepository;
    private final VoteRepository voteRepository;
    private final CommentRepository commentRepository;
    private final CommentLikeRepository likeRepository;
    private final CommentReportRepository reportRepository;
    private final SavedDecisionRepository savedRepository;
    private final NotificationRepository notificationRepository;
    private final CommunityRepository communityRepository;
    private final CommunityMemberRepository memberRepository;
    private final UserRepository userRepository;
    private final DecisionAccessService access;
    private final RoleAccessService roles;
    private final CurrentUserService currentUser;

    public AnalyticsService(DecisionRepository decisionRepository,
                            DecisionOptionRepository decisionOptionRepository,
                            PollRepository pollRepository,
                            PollOptionRepository pollOptionRepository,
                            PollParticipationRepository participationRepository,
                            VoteRepository voteRepository,
                            CommentRepository commentRepository,
                            CommentLikeRepository likeRepository,
                            CommentReportRepository reportRepository,
                            SavedDecisionRepository savedRepository,
                            NotificationRepository notificationRepository,
                            CommunityRepository communityRepository,
                            CommunityMemberRepository memberRepository,
                            UserRepository userRepository,
                            DecisionAccessService access,
                            RoleAccessService roles,
                            CurrentUserService currentUser) {
        this.decisionRepository = decisionRepository;
        this.decisionOptionRepository = decisionOptionRepository;
        this.pollRepository = pollRepository;
        this.pollOptionRepository = pollOptionRepository;
        this.participationRepository = participationRepository;
        this.voteRepository = voteRepository;
        this.commentRepository = commentRepository;
        this.likeRepository = likeRepository;
        this.reportRepository = reportRepository;
        this.savedRepository = savedRepository;
        this.notificationRepository = notificationRepository;
        this.communityRepository = communityRepository;
        this.memberRepository = memberRepository;
        this.userRepository = userRepository;
        this.access = access;
        this.roles = roles;
        this.currentUser = currentUser;
    }

    // ------------------------------------------------------------------ my activity

    @Transactional(readOnly = true)
    public MyAnalytics mine(String email) {
        User user = currentUser.require(email);
        List<Decision> decisions = decisionRepository.findByOwnerIdOrderByCreatedAtDesc(user.getId());
        List<Comment> myComments = commentRepository.findByAuthorId(user.getId());

        List<LocalDateTime> activity = new ArrayList<>();
        decisions.forEach(d -> activity.add(d.getCreatedAt()));
        myComments.forEach(c -> activity.add(c.getCreatedAt()));

        return new MyAnalytics(
                decisions.size(),
                countBy(decisions, Decision::getStatus),
                countBy(decisions, Decision::getCategory),
                pollRepository.countByCreatedBy(user.getId()),
                participationRepository.countByUserId(user.getId()),
                myComments.stream().filter(c -> !c.isDeleted()).count(),
                savedRepository.findByUserIdOrderByCreatedAtDesc(user.getId()).size(),
                notificationRepository.countByUserIdAndSeenFalse(user.getId()),
                perDay(activity));
    }

    // ------------------------------------------------------------------ one decision

    /** Owners and moderators of the decision can see how much engagement it gets. */
    @Transactional(readOnly = true)
    public DecisionAnalytics decision(String email, String decisionId) {
        User user = currentUser.require(email);
        Decision decision = access.getViewable(decisionId, user);
        if (!roles.canModerate(decision, user)) {
            throw new AccessDeniedException("Only the owner or a moderator can see these analytics");
        }

        List<Poll> polls = pollRepository.findByDecisionIdOrderByCreatedAtDesc(decisionId);
        List<PollSummary> summaries = new ArrayList<>();
        long totalVoters = 0;
        long openPolls = 0;
        for (Poll poll : polls) {
            long voters = participationRepository.countByPollId(poll.getId());
            totalVoters += voters;
            boolean open = "OPEN".equals(poll.getStatus())
                    && (poll.getClosesAt() == null || poll.getClosesAt().isAfter(LocalDateTime.now(ZoneOffset.UTC)));
            if (open) {
                openPolls++;
            }
            summaries.add(new PollSummary(poll.getId(), poll.getQuestion(), open ? "OPEN" : "CLOSED",
                    voters, leadingOption(poll)));
        }

        List<Comment> comments = commentRepository.findByDecisionIdOrderByCreatedAtAsc(decisionId).stream()
                .filter(c -> !c.isDeleted())
                .toList();
        long replies = comments.stream().filter(c -> c.getParentId() != null).count();
        Set<String> commenters = comments.stream().map(Comment::getAuthorId).collect(Collectors.toSet());
        long likes = comments.isEmpty() ? 0
                : likeRepository.findByCommentIdIn(comments.stream().map(Comment::getId).toList()).size();

        return new DecisionAnalytics(
                decision.getId(), decision.getTitle(), decision.getStatus(),
                (int) decisionOptionRepository.countByDecisionId(decisionId),
                polls.size(), openPolls, totalVoters,
                comments.size() - replies, replies, commenters.size(), likes,
                savedRepository.countByDecisionId(decisionId),
                summaries,
                perDay(comments.stream().map(Comment::getCreatedAt).toList()));
    }

    // ------------------------------------------------------------------ one community

    @Transactional(readOnly = true)
    public CommunityAnalytics community(String email, String communityId) {
        User user = currentUser.require(email);
        Community community = communityRepository.findById(communityId)
                .orElseThrow(() -> new ResourceNotFoundException("Community not found"));
        if (!roles.isCommunityManager(communityId, user.getId()) && !roles.isSiteModerator(user)) {
            throw new AccessDeniedException("Only community admins and moderators can see these analytics");
        }

        List<CommunityMember> members = memberRepository.findByCommunityId(communityId);
        List<Decision> decisions = decisionRepository.findByCommunityIdOrderByCreatedAtDesc(communityId);
        List<String> decisionIds = decisions.stream().map(Decision::getId).toList();
        long pollCount = decisionIds.isEmpty() ? 0 : pollRepository.findByDecisionIdIn(decisionIds).size();

        Map<String, Long> commentsByDecision = new LinkedHashMap<>();
        long commentCount = 0;
        if (!decisionIds.isEmpty()) {
            for (Comment comment : commentRepository.findByDecisionIdInOrderByCreatedAtAsc(decisionIds)) {
                if (!comment.isDeleted()) {
                    commentCount++;
                    commentsByDecision.merge(comment.getDecisionId(), 1L, Long::sum);
                }
            }
        }
        Map<String, String> titles = decisions.stream()
                .collect(Collectors.toMap(Decision::getId, Decision::getTitle));
        List<NamedCount> mostDiscussed = commentsByDecision.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .limit(5)
                .map(e -> new NamedCount(titles.get(e.getKey()), e.getValue()))
                .toList();

        return new CommunityAnalytics(community.getId(), community.getName(), members.size(),
                countBy(members, CommunityMember::getRole),
                decisions.size(), countBy(decisions, Decision::getStatus),
                pollCount, commentCount, mostDiscussed);
    }

    // ------------------------------------------------------------------ whole platform (admin)

    @Transactional(readOnly = true)
    public PlatformAnalytics platform() {
        List<User> users = userRepository.findAll();
        List<Decision> decisions = decisionRepository.findAll();
        LocalDateTime weekAgo = LocalDateTime.now(ZoneOffset.UTC).minusDays(7);

        return new PlatformAnalytics(
                users.size(),
                users.stream().filter(u -> u.getCreatedAt().isAfter(weekAgo)).count(),
                communityRepository.count(),
                decisions.size(),
                countBy(decisions, Decision::getStatus),
                countBy(decisions, Decision::getCategory),
                pollRepository.count(),
                participationRepository.count(),
                commentRepository.countByDeletedFalse(),
                reportRepository.countByStatus(ReportStatus.OPEN.name()),
                perDay(users.stream().map(User::getCreatedAt).toList()));
    }

    // ------------------------------------------------------------------ helpers

    private <T> List<NamedCount> countBy(List<T> items, Function<T, String> key) {
        Map<String, Long> counts = items.stream()
                .collect(Collectors.groupingBy(item -> String.valueOf(key.apply(item)), Collectors.counting()));
        return counts.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed()
                        .thenComparing(Map.Entry.comparingByKey()))
                .map(e -> new NamedCount(e.getKey(), e.getValue()))
                .toList();
    }

    /** One entry for each of the last 14 days (oldest first), including days with zero. */
    private List<DayCount> perDay(List<LocalDateTime> times) {
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        Map<LocalDate, Long> counts = new LinkedHashMap<>();
        for (int i = DAYS - 1; i >= 0; i--) {
            counts.put(today.minusDays(i), 0L);
        }
        for (LocalDateTime time : times) {
            if (time != null) {
                counts.computeIfPresent(time.toLocalDate(), (date, count) -> count + 1);
            }
        }
        return counts.entrySet().stream().map(e -> new DayCount(e.getKey(), e.getValue())).toList();
    }

    /** Label of the option that is currently ahead in a poll (null when nobody voted yet). */
    private String leadingOption(Poll poll) {
        List<Vote> votes = voteRepository.findByPollId(poll.getId());
        if (votes.isEmpty()) {
            return null;
        }
        boolean rating = "RATING".equals(poll.getPollType());
        Map<String, List<Vote>> byOption = votes.stream().collect(Collectors.groupingBy(Vote::getPollOptionId));
        String bestId = null;
        double best = -1;
        for (Map.Entry<String, List<Vote>> entry : byOption.entrySet()) {
            double score = rating
                    ? entry.getValue().stream().mapToInt(v -> v.getRating() == null ? 0 : v.getRating()).average().orElse(0)
                    : entry.getValue().size();
            if (score > best) {
                best = score;
                bestId = entry.getKey();
            }
        }
        final String winnerId = bestId;
        return pollOptionRepository.findByPollIdOrderByDisplayOrderAsc(poll.getId()).stream()
                .filter(o -> o.getId().equals(winnerId))
                .map(PollOption::getLabel)
                .findFirst()
                .orElse(null);
    }
}
