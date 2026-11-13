package com.decisionhub.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

/** Maps the `polls` table. */
@Entity
@Table(name = "polls")
public class Poll extends BaseEntity {

    @Column(name = "decision_id", length = 36, nullable = false)
    private String decisionId;

    @Column(name = "created_by", length = 36, nullable = false)
    private String createdBy;

    @Column(name = "question", length = 300, nullable = false)
    private String question;

    @Column(name = "poll_type", length = 20, nullable = false)
    private String pollType;

    @Column(name = "anonymous", nullable = false)
    private boolean anonymous;

    @Column(name = "allow_vote_change", nullable = false)
    private boolean allowVoteChange;

    @Column(name = "max_choices")
    private Integer maxChoices;

    @Column(name = "closes_at")
    private LocalDateTime closesAt;

    @Column(name = "closed_at")
    private LocalDateTime closedAt;

    @Column(name = "status", length = 10, nullable = false)
    private String status;

    public String getDecisionId() {
        return decisionId;
    }

    public void setDecisionId(String decisionId) {
        this.decisionId = decisionId;
    }

    public String getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(String createdBy) {
        this.createdBy = createdBy;
    }

    public String getQuestion() {
        return question;
    }

    public void setQuestion(String question) {
        this.question = question;
    }

    public String getPollType() {
        return pollType;
    }

    public void setPollType(String pollType) {
        this.pollType = pollType;
    }

    public boolean isAnonymous() {
        return anonymous;
    }

    public void setAnonymous(boolean anonymous) {
        this.anonymous = anonymous;
    }

    public boolean isAllowVoteChange() {
        return allowVoteChange;
    }

    public void setAllowVoteChange(boolean allowVoteChange) {
        this.allowVoteChange = allowVoteChange;
    }

    public Integer getMaxChoices() {
        return maxChoices;
    }

    public void setMaxChoices(Integer maxChoices) {
        this.maxChoices = maxChoices;
    }

    public LocalDateTime getClosesAt() {
        return closesAt;
    }

    public void setClosesAt(LocalDateTime closesAt) {
        this.closesAt = closesAt;
    }

    public LocalDateTime getClosedAt() {
        return closedAt;
    }

    public void setClosedAt(LocalDateTime closedAt) {
        this.closedAt = closedAt;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
