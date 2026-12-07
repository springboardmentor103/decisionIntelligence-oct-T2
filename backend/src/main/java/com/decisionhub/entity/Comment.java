package com.decisionhub.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Maps the `comments` table. Replies point to their parent with parentId. Deleting is "soft" (deleted = true). */
@Entity
@Table(name = "comments")
public class Comment extends BaseEntity {

    @Column(name = "decision_id", length = 36, nullable = false)
    private String decisionId;

    @Column(name = "option_id", length = 36)
    private String optionId;

    @Column(name = "parent_id", length = 36)
    private String parentId;

    @Column(name = "author_id", length = 36, nullable = false)
    private String authorId;

    @Column(name = "content", nullable = false)
    private String content;

    @Column(name = "deleted", nullable = false)
    private boolean deleted;

    @Column(name = "comment_type", length = 30, nullable = false)
    private String commentType = "COMMENT";

    public String getCommentType() {
        return commentType;
    }

    public void setCommentType(String commentType) {
        this.commentType = commentType;
    }

    public String getDecisionId() {
        return decisionId;
    }

    public void setDecisionId(String decisionId) {
        this.decisionId = decisionId;
    }

    public String getOptionId() {
        return optionId;
    }

    public void setOptionId(String optionId) {
        this.optionId = optionId;
    }

    public String getParentId() {
        return parentId;
    }

    public void setParentId(String parentId) {
        this.parentId = parentId;
    }

    public String getAuthorId() {
        return authorId;
    }

    public void setAuthorId(String authorId) {
        this.authorId = authorId;
    }

    public String getContent() {
        return content;
    }

    public void setContent(String content) {
        this.content = content;
    }

    public boolean isDeleted() {
        return deleted;
    }

    public void setDeleted(boolean deleted) {
        this.deleted = deleted;
    }
}
