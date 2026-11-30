package com.decisionhub.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Maps the `comment_likes` table (one row per user per comment). */
@Entity
@Table(name = "comment_likes")
public class CommentLike extends BaseEntity {

    @Column(name = "comment_id", length = 36, nullable = false)
    private String commentId;

    @Column(name = "user_id", length = 36, nullable = false)
    private String userId;

    public String getCommentId() {
        return commentId;
    }

    public void setCommentId(String commentId) {
        this.commentId = commentId;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }
}
