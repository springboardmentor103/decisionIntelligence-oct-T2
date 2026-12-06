package com.decisionhub.service;

import com.decisionhub.dto.CommentDtos.CommentResponse;
import com.decisionhub.dto.CommentDtos.CreateCommentRequest;
import com.decisionhub.dto.CommentDtos.LikeResponse;
import com.decisionhub.dto.CommentDtos.UpdateCommentRequest;
import com.decisionhub.entity.Comment;
import com.decisionhub.entity.CommentLike;
import com.decisionhub.entity.Decision;
import com.decisionhub.entity.DecisionOption;
import com.decisionhub.entity.User;
import com.decisionhub.enums.CommentType;
import com.decisionhub.util.EnumParser;
import com.decisionhub.enums.NotificationType;
import com.decisionhub.exception.BadRequestException;
import com.decisionhub.exception.ResourceNotFoundException;
import com.decisionhub.repository.CommentLikeRepository;
import com.decisionhub.repository.CommentRepository;
import com.decisionhub.repository.DecisionOptionRepository;
import com.decisionhub.repository.UserRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/** Discussion forum on a decision: comments, one level of replies, likes, edit and delete. */
@Service
public class CommentService {

    private final CommentRepository commentRepository;
    private final CommentLikeRepository likeRepository;
    private final DecisionOptionRepository optionRepository;
    private final UserRepository userRepository;
    private final DecisionAccessService access;
    private final RoleAccessService roles;
    private final NotificationService notifications;
    private final AuditService audit;
    private final CurrentUserService currentUser;

    public CommentService(CommentRepository commentRepository,
                          CommentLikeRepository likeRepository,
                          DecisionOptionRepository optionRepository,
                          UserRepository userRepository,
                          DecisionAccessService access,
                          RoleAccessService roles,
                          NotificationService notifications,
                          AuditService audit,
                          CurrentUserService currentUser) {
        this.commentRepository = commentRepository;
        this.likeRepository = likeRepository;
        this.optionRepository = optionRepository;
        this.userRepository = userRepository;
        this.access = access;
        this.roles = roles;
        this.notifications = notifications;
        this.audit = audit;
        this.currentUser = currentUser;
    }

    // ------------------------------------------------------------------ read

    /** All comments of a decision as a thread: top-level comments, each with its replies. */
    @Transactional(readOnly = true)
    public List<CommentResponse> list(String email, String decisionId, String optionId, String type) {
        User user = currentUser.require(email);
        Decision decision = access.getViewable(decisionId, user);
        List<Comment> all = commentRepository.findByDecisionIdOrderByCreatedAtAsc(decisionId);
        if (type != null && !type.isBlank()) {
            // Keep the wanted kind of top-level comments together with all replies (replies are COMMENT by default).
            String wanted = EnumParser.parse(CommentType.class, type, "comment type").name();
            java.util.Set<String> keep = all.stream()
                    .filter(c -> c.getParentId() == null && wanted.equals(c.getCommentType()))
                    .map(Comment::getId).collect(java.util.stream.Collectors.toSet());
            all = all.stream().filter(c -> c.getParentId() == null ? keep.contains(c.getId()) : keep.contains(c.getParentId())).toList();
        }
        return buildThread(all, decision, user, optionId);
    }

    // ------------------------------------------------------------------ write

    @Transactional
    public CommentResponse create(String email, String decisionId, CreateCommentRequest request) {
        User user = currentUser.require(email);
        Decision decision = access.getViewable(decisionId, user);

        Comment parent = null;
        if (request.parentId() != null && !request.parentId().isBlank()) {
            parent = commentRepository.findById(request.parentId())
                    .filter(c -> c.getDecisionId().equals(decisionId))
                    .orElseThrow(() -> new BadRequestException("The comment you are replying to does not exist"));
            if (parent.isDeleted()) {
                throw new BadRequestException("You cannot reply to a removed comment");
            }
            // Replies stay one level deep: a reply to a reply is attached to the top comment.
            if (parent.getParentId() != null) {
                parent = commentRepository.findById(parent.getParentId()).orElse(parent);
            }
        }

        String optionId = null;
        if (request.optionId() != null && !request.optionId().isBlank()) {
            DecisionOption option = optionRepository.findById(request.optionId())
                    .filter(o -> o.getDecisionId().equals(decisionId))
                    .orElseThrow(() -> new BadRequestException("That option does not belong to this decision"));
            optionId = option.getId();
        }

        CommentType type = request.commentType() == null || request.commentType().isBlank()
                ? CommentType.COMMENT
                : EnumParser.parse(CommentType.class, request.commentType(), "comment type");
        if (type == CommentType.EXPERT_RECOMMENDATION
                && !(roles.isSiteModerator(user) || roles.isCommunityManager(decision.getCommunityId(), user.getId()))) {
            throw new BadRequestException("Only moderators and administrators can post expert recommendations");
        }

        Comment comment = new Comment();
        comment.setCommentType(type.name());
        comment.setDecisionId(decisionId);
        comment.setAuthorId(user.getId());
        comment.setContent(request.content().trim());
        comment.setParentId(parent == null ? null : parent.getId());
        comment.setOptionId(optionId);
        comment.setDeleted(false);
        comment = commentRepository.save(comment);

        String link = "/decisions/" + decisionId;
        if (parent != null) {
            if (!parent.getAuthorId().equals(user.getId())) {
                notifications.notify(parent.getAuthorId(), NotificationType.COMMENT_REPLY,
                        user.getFullName() + " replied to your comment",
                        "On \"" + decision.getTitle() + "\": " + preview(comment.getContent()), link);
            }
        } else if (!decision.getOwnerId().equals(user.getId())) {
            notifications.notify(decision.getOwnerId(), NotificationType.COMMENT_ON_DECISION,
                    user.getFullName() + " commented on your decision",
                    "\"" + decision.getTitle() + "\": " + preview(comment.getContent()), link);
        }
        return single(comment, decision, user);
    }

    @Transactional
    public CommentResponse update(String email, String commentId, UpdateCommentRequest request) {
        User user = currentUser.require(email);
        Comment comment = findComment(commentId);
        Decision decision = access.getViewable(comment.getDecisionId(), user);
        if (comment.isDeleted()) {
            throw new BadRequestException("This comment was removed and cannot be edited");
        }
        if (!comment.getAuthorId().equals(user.getId())) {
            throw new AccessDeniedException("You can edit only your own comments");
        }
        comment.setContent(request.content().trim());
        comment = commentRepository.save(comment);
        return single(comment, decision, user);
    }

    /** The author may delete their comment. Moderators may remove anyone's comment (logged in the audit log). */
    @Transactional
    public void delete(String email, String commentId) {
        User user = currentUser.require(email);
        Comment comment = findComment(commentId);
        Decision decision = access.getViewable(comment.getDecisionId(), user);
        if (comment.isDeleted()) {
            return;
        }
        boolean mine = comment.getAuthorId().equals(user.getId());
        if (!mine && !roles.canModerate(decision, user)) {
            throw new AccessDeniedException("You can delete only your own comments");
        }
        comment.setDeleted(true);
        commentRepository.save(comment);

        if (!mine) {
            audit.log(user.getId(), "COMMENT_REMOVED", "COMMENT", comment.getId(),
                    "Removed by moderator from decision " + decision.getId());
            notifications.notify(comment.getAuthorId(), NotificationType.COMMENT_REMOVED,
                    "Your comment was removed",
                    "A moderator removed your comment on \"" + decision.getTitle() + "\".",
                    "/decisions/" + decision.getId());
        }
    }

    @Transactional
    public LikeResponse like(String email, String commentId) {
        User user = currentUser.require(email);
        Comment comment = findComment(commentId);
        Decision decision = access.getViewable(comment.getDecisionId(), user);
        if (comment.isDeleted()) {
            throw new BadRequestException("You cannot like a removed comment");
        }
        if (!likeRepository.existsByCommentIdAndUserId(commentId, user.getId())) {
            CommentLike like = new CommentLike();
            like.setCommentId(commentId);
            like.setUserId(user.getId());
            likeRepository.save(like);
            if (!comment.getAuthorId().equals(user.getId())) {
                notifications.notify(comment.getAuthorId(), NotificationType.COMMENT_LIKED,
                        user.getFullName() + " liked your comment",
                        "On \"" + decision.getTitle() + "\": " + preview(comment.getContent()),
                        "/decisions/" + decision.getId());
            }
        }
        return new LikeResponse(commentId, likeRepository.countByCommentId(commentId), true);
    }

    @Transactional
    public LikeResponse unlike(String email, String commentId) {
        User user = currentUser.require(email);
        Comment comment = findComment(commentId);
        access.getViewable(comment.getDecisionId(), user);
        likeRepository.findByCommentIdAndUserId(commentId, user.getId()).ifPresent(likeRepository::delete);
        return new LikeResponse(commentId, likeRepository.countByCommentId(commentId), false);
    }

    // ------------------------------------------------------------------ private

    private Comment findComment(String commentId) {
        return commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("Comment not found"));
    }

    private CommentResponse single(Comment comment, Decision decision, User viewer) {
        return buildThread(List.of(comment), decision, viewer, null).get(0);
    }

    private static String preview(String text) {
        return text.length() <= 80 ? text : text.substring(0, 79) + "…";
    }

    /** Builds the response tree for the given comments (replies are grouped under their parent). */
    private List<CommentResponse> buildThread(List<Comment> comments, Decision decision, User viewer, String optionFilter) {
        if (comments.isEmpty()) {
            return List.of();
        }
        List<String> commentIds = comments.stream().map(Comment::getId).toList();

        Map<String, Long> likeCounts = new HashMap<>();
        Set<String> likedByMe = new HashSet<>();
        likeRepository.findByCommentIdIn(commentIds).forEach(like -> {
            likeCounts.merge(like.getCommentId(), 1L, Long::sum);
            if (like.getUserId().equals(viewer.getId())) {
                likedByMe.add(like.getCommentId());
            }
        });

        Map<String, String> names = new HashMap<>();
        userRepository.findAllById(comments.stream().map(Comment::getAuthorId).distinct().toList())
                .forEach(u -> names.put(u.getId(), u.getFullName()));

        boolean moderator = roles.canModerate(decision, viewer);

        Map<String, List<CommentResponse>> repliesByParent = new LinkedHashMap<>();
        List<Comment> topLevel = new ArrayList<>();
        for (Comment comment : comments) {
            if (comment.getParentId() == null) {
                topLevel.add(comment);
            } else {
                repliesByParent.computeIfAbsent(comment.getParentId(), k -> new ArrayList<>())
                        .add(toResponse(comment, names, likeCounts, likedByMe, viewer, moderator, List.of()));
            }
        }

        List<CommentResponse> result = new ArrayList<>();
        for (Comment comment : topLevel) {
            if (optionFilter != null && !optionFilter.isBlank() && !optionFilter.equals(comment.getOptionId())) {
                continue;
            }
            result.add(toResponse(comment, names, likeCounts, likedByMe, viewer, moderator,
                    repliesByParent.getOrDefault(comment.getId(), List.of())));
        }
        // A single reply built on its own (create/update of a reply) has no top-level comment in the list.
        if (result.isEmpty() && topLevel.isEmpty() && comments.size() == 1) {
            result.addAll(repliesByParent.values().stream().flatMap(List::stream).collect(Collectors.toList()));
        }
        return result;
    }

    private CommentResponse toResponse(Comment c, Map<String, String> names, Map<String, Long> likeCounts,
                                       Set<String> likedByMe, User viewer, boolean moderator,
                                       List<CommentResponse> replies) {
        boolean mine = c.getAuthorId().equals(viewer.getId());
        boolean edited = c.getUpdatedAt() != null && c.getCreatedAt() != null
                && c.getUpdatedAt().isAfter(c.getCreatedAt().plusSeconds(1));
        return new CommentResponse(
                c.getId(), c.getDecisionId(), c.getOptionId(), c.getParentId(),
                c.getCommentType() == null ? "COMMENT" : c.getCommentType(), c.getAuthorId(),
                names.get(c.getAuthorId()),
                c.isDeleted() ? "[This comment was removed]" : c.getContent(),
                c.isDeleted(), edited && !c.isDeleted(),
                c.isDeleted() ? 0 : likeCounts.getOrDefault(c.getId(), 0L),
                likedByMe.contains(c.getId()),
                mine && !c.isDeleted(),
                !c.isDeleted() && (mine || moderator),
                c.getCreatedAt(), c.getUpdatedAt(), replies);
    }
}
