package com.decisionhub.service;

import com.decisionhub.dto.ModerationDtos.AuditLogResponse;
import com.decisionhub.dto.ModerationDtos.ReportCommentRequest;
import com.decisionhub.dto.ModerationDtos.ReportResponse;
import com.decisionhub.dto.ModerationDtos.ResolveReportRequest;
import com.decisionhub.entity.AuditLog;
import com.decisionhub.entity.Comment;
import com.decisionhub.entity.CommentReport;
import com.decisionhub.entity.CommunityMember;
import com.decisionhub.entity.Decision;
import com.decisionhub.entity.User;
import com.decisionhub.enums.CommunityRole;
import com.decisionhub.enums.NotificationType;
import com.decisionhub.enums.ReportAction;
import com.decisionhub.enums.ReportStatus;
import com.decisionhub.exception.BadRequestException;
import com.decisionhub.exception.ConflictException;
import com.decisionhub.exception.ResourceNotFoundException;
import com.decisionhub.repository.AuditLogRepository;
import com.decisionhub.repository.CommentReportRepository;
import com.decisionhub.repository.CommentRepository;
import com.decisionhub.repository.CommunityMemberRepository;
import com.decisionhub.repository.DecisionRepository;
import com.decisionhub.repository.UserRepository;
import com.decisionhub.util.EnumParser;
import com.decisionhub.util.NumberUtil;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Feedback and moderation workflow:
 * a member reports a comment, moderators review it, then remove the comment or dismiss the report.
 */
@Service
public class ModerationService {

    private final CommentReportRepository reportRepository;
    private final CommentRepository commentRepository;
    private final DecisionRepository decisionRepository;
    private final CommunityMemberRepository memberRepository;
    private final UserRepository userRepository;
    private final AuditLogRepository auditLogRepository;
    private final DecisionAccessService access;
    private final RoleAccessService roles;
    private final NotificationService notifications;
    private final AuditService audit;
    private final CurrentUserService currentUser;

    public ModerationService(CommentReportRepository reportRepository,
                             CommentRepository commentRepository,
                             DecisionRepository decisionRepository,
                             CommunityMemberRepository memberRepository,
                             UserRepository userRepository,
                             AuditLogRepository auditLogRepository,
                             DecisionAccessService access,
                             RoleAccessService roles,
                             NotificationService notifications,
                             AuditService audit,
                             CurrentUserService currentUser) {
        this.reportRepository = reportRepository;
        this.commentRepository = commentRepository;
        this.decisionRepository = decisionRepository;
        this.memberRepository = memberRepository;
        this.userRepository = userRepository;
        this.auditLogRepository = auditLogRepository;
        this.access = access;
        this.roles = roles;
        this.notifications = notifications;
        this.audit = audit;
        this.currentUser = currentUser;
    }

    // ------------------------------------------------------------------ report a comment

    @Transactional
    public ReportResponse report(String email, String commentId, ReportCommentRequest request) {
        User user = currentUser.require(email);
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("Comment not found"));
        Decision decision = access.getViewable(comment.getDecisionId(), user);
        if (comment.isDeleted()) {
            throw new BadRequestException("This comment was already removed");
        }
        if (comment.getAuthorId().equals(user.getId())) {
            throw new BadRequestException("You cannot report your own comment");
        }
        if (reportRepository.existsByCommentIdAndReporterId(commentId, user.getId())) {
            throw new ConflictException("You have already reported this comment");
        }

        CommentReport report = new CommentReport();
        report.setCommentId(commentId);
        report.setReporterId(user.getId());
        report.setReason(request.reason().trim());
        report.setStatus(ReportStatus.OPEN.name());
        report = reportRepository.save(report);

        // Tell the people who can act on it: the decision owner and the community's admins and moderators.
        Set<String> reviewers = new LinkedHashSet<>();
        reviewers.add(decision.getOwnerId());
        if (decision.getCommunityId() != null) {
            for (CommunityMember member : memberRepository.findByCommunityId(decision.getCommunityId())) {
                if (CommunityRole.ADMIN.name().equals(member.getRole())
                        || CommunityRole.MODERATOR.name().equals(member.getRole())) {
                    reviewers.add(member.getUserId());
                }
            }
        }
        notifications.notifyAll(reviewers, user.getId(), NotificationType.COMMENT_REPORTED,
                "A comment was reported", "On \"" + decision.getTitle() + "\": " + report.getReason(),
                "/moderation");
        return toResponses(List.of(report)).get(0);
    }

    // ------------------------------------------------------------------ review

    /** Reports the viewer is allowed to moderate. status is optional: OPEN, RESOLVED or DISMISSED. */
    @Transactional(readOnly = true)
    public List<ReportResponse> listReports(String email, String status) {
        User user = currentUser.require(email);
        List<CommentReport> reports = (status == null || status.isBlank())
                ? reportRepository.findAllByOrderByCreatedAtDesc()
                : reportRepository.findByStatusOrderByCreatedAtDesc(
                        EnumParser.parse(ReportStatus.class, status, "status").name());

        Map<String, Comment> comments = new HashMap<>();
        commentRepository.findAllById(reports.stream().map(CommentReport::getCommentId).distinct().toList())
                .forEach(c -> comments.put(c.getId(), c));
        Map<String, Decision> decisions = new HashMap<>();
        decisionRepository.findAllById(comments.values().stream().map(Comment::getDecisionId).distinct().toList())
                .forEach(d -> decisions.put(d.getId(), d));

        List<CommentReport> allowed = reports.stream()
                .filter(r -> {
                    Comment comment = comments.get(r.getCommentId());
                    Decision decision = comment == null ? null : decisions.get(comment.getDecisionId());
                    return decision != null && roles.canModerate(decision, user);
                })
                .toList();
        return toResponses(allowed);
    }

    @Transactional
    public ReportResponse resolve(String email, String reportId, ResolveReportRequest request) {
        User user = currentUser.require(email);
        ReportAction action = EnumParser.parse(ReportAction.class, request.action(), "action");
        CommentReport report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("Report not found"));
        Comment comment = commentRepository.findById(report.getCommentId())
                .orElseThrow(() -> new ResourceNotFoundException("Comment not found"));
        Decision decision = decisionRepository.findById(comment.getDecisionId())
                .orElseThrow(() -> new ResourceNotFoundException("Decision not found"));
        if (!roles.canModerate(decision, user)) {
            throw new AccessDeniedException("You cannot moderate this report");
        }
        if (!ReportStatus.OPEN.name().equals(report.getStatus())) {
            throw new BadRequestException("This report was already handled");
        }

        String link = "/decisions/" + decision.getId();
        if (action == ReportAction.REMOVE_COMMENT) {
            comment.setDeleted(true);
            commentRepository.save(comment);
            // Every open report about this comment is finished by removing it.
            for (CommentReport other : reportRepository.findByCommentIdAndStatus(comment.getId(), ReportStatus.OPEN.name())) {
                close(other, ReportStatus.RESOLVED, user);
                notifications.notify(other.getReporterId(), NotificationType.REPORT_RESOLVED,
                        "Thanks, the comment was removed",
                        "A moderator removed the comment you reported on \"" + decision.getTitle() + "\".", link);
            }
            notifications.notify(comment.getAuthorId(), NotificationType.COMMENT_REMOVED,
                    "Your comment was removed",
                    "A moderator removed your comment on \"" + decision.getTitle() + "\" after a report.", link);
            audit.log(user.getId(), "REPORT_RESOLVED_REMOVED", "COMMENT", comment.getId(),
                    "Report " + report.getId() + ": " + report.getReason());
        } else {
            close(report, ReportStatus.DISMISSED, user);
            notifications.notify(report.getReporterId(), NotificationType.REPORT_RESOLVED,
                    "Your report was reviewed",
                    "A moderator reviewed your report on \"" + decision.getTitle() + "\" and took no action.", link);
            audit.log(user.getId(), "REPORT_DISMISSED", "COMMENT", comment.getId(),
                    "Report " + report.getId() + ": " + report.getReason());
        }
        CommentReport fresh = reportRepository.findById(reportId).orElse(report);
        return toResponses(List.of(fresh)).get(0);
    }

    // ------------------------------------------------------------------ audit log (admin only)

    @Transactional(readOnly = true)
    public List<AuditLogResponse> auditLogs(String action) {
        String wanted = NumberUtil.blankToNull(action);
        List<AuditLog> logs = wanted == null
                ? auditLogRepository.findTop100ByOrderByCreatedAtDesc()
                : auditLogRepository.findTop100ByActionOrderByCreatedAtDesc(wanted.toUpperCase());
        Map<String, String> names = new HashMap<>();
        userRepository.findAllById(logs.stream().map(AuditLog::getActorId)
                .filter(id -> id != null).distinct().toList())
                .forEach(u -> names.put(u.getId(), u.getFullName()));
        return logs.stream()
                .map(l -> new AuditLogResponse(l.getId(), l.getActorId(), names.get(l.getActorId()), l.getAction(),
                        l.getEntityType(), l.getEntityId(), l.getDetails(), l.getCreatedAt()))
                .toList();
    }

    // ------------------------------------------------------------------ private

    private void close(CommentReport report, ReportStatus status, User moderator) {
        report.setStatus(status.name());
        report.setResolvedBy(moderator.getId());
        reportRepository.save(report);
    }

    private List<ReportResponse> toResponses(List<CommentReport> reports) {
        if (reports.isEmpty()) {
            return List.of();
        }
        Map<String, Comment> comments = new HashMap<>();
        commentRepository.findAllById(reports.stream().map(CommentReport::getCommentId).distinct().toList())
                .forEach(c -> comments.put(c.getId(), c));
        Map<String, Decision> decisions = new HashMap<>();
        decisionRepository.findAllById(comments.values().stream().map(Comment::getDecisionId).distinct().toList())
                .forEach(d -> decisions.put(d.getId(), d));

        Set<String> userIds = new LinkedHashSet<>();
        for (CommentReport report : reports) {
            userIds.add(report.getReporterId());
            Comment comment = comments.get(report.getCommentId());
            if (comment != null) {
                userIds.add(comment.getAuthorId());
            }
        }
        Map<String, String> names = new HashMap<>();
        userRepository.findAllById(userIds).forEach(u -> names.put(u.getId(), u.getFullName()));

        return reports.stream().map(r -> {
            Comment comment = comments.get(r.getCommentId());
            Decision decision = comment == null ? null : decisions.get(comment.getDecisionId());
            return new ReportResponse(
                    r.getId(), r.getCommentId(),
                    comment == null ? null : comment.getContent(),
                    comment == null ? null : comment.getAuthorId(),
                    comment == null ? null : names.get(comment.getAuthorId()),
                    comment != null && comment.isDeleted(),
                    decision == null ? null : decision.getId(),
                    decision == null ? null : decision.getTitle(),
                    r.getReporterId(), names.get(r.getReporterId()), r.getReason(), r.getStatus(),
                    r.getResolvedBy(), r.getCreatedAt(), r.getUpdatedAt());
        }).toList();
    }
}
