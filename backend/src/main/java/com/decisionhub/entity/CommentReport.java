package com.decisionhub.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Maps the `comment_reports` table: a user flags a comment, a moderator reviews it. */
@Entity
@Table(name = "comment_reports")
public class CommentReport extends BaseEntity {

    @Column(name = "comment_id", length = 36, nullable = false)
    private String commentId;

    @Column(name = "reporter_id", length = 36, nullable = false)
    private String reporterId;

    @Column(name = "reason", length = 300, nullable = false)
    private String reason;

    @Column(name = "status", length = 20, nullable = false)
    private String status;

    @Column(name = "resolved_by", length = 36)
    private String resolvedBy;

    public String getCommentId() {
        return commentId;
    }

    public void setCommentId(String commentId) {
        this.commentId = commentId;
    }

    public String getReporterId() {
        return reporterId;
    }

    public void setReporterId(String reporterId) {
        this.reporterId = reporterId;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getResolvedBy() {
        return resolvedBy;
    }

    public void setResolvedBy(String resolvedBy) {
        this.resolvedBy = resolvedBy;
    }
}
