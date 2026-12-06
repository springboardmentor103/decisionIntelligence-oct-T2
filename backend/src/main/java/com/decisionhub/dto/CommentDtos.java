package com.decisionhub.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;
import java.util.List;

/** Request and response shapes for discussion comments. */
public final class CommentDtos {

    private CommentDtos() {
    }

    /** parentId (reply) and optionId (comment about one option) are both optional. */
    public record CreateCommentRequest(
            @NotBlank(message = "Comment cannot be empty")
            @Size(max = 2000, message = "Comment must be at most 2000 characters")
            String content,
            String parentId,
            String optionId,
            /** COMMENT (default), SUGGESTION, ADVICE or EXPERT_RECOMMENDATION (moderators and admins only). */
            String commentType) {
    }

    public record UpdateCommentRequest(
            @NotBlank(message = "Comment cannot be empty")
            @Size(max = 2000, message = "Comment must be at most 2000 characters")
            String content) {
    }

    /** A removed comment keeps its place in the thread but its text is hidden. */
    public record CommentResponse(
            String id,
            String decisionId,
            String optionId,
            String parentId,
            String commentType,
            String authorId,
            String authorName,
            String content,
            boolean deleted,
            boolean edited,
            long likeCount,
            boolean likedByMe,
            boolean canEdit,
            boolean canDelete,
            LocalDateTime createdAt,
            LocalDateTime updatedAt,
            List<CommentResponse> replies) {
    }

    public record LikeResponse(String commentId, long likeCount, boolean likedByMe) {
    }
}
