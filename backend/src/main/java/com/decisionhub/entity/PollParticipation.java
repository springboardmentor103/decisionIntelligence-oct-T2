package com.decisionhub.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Maps the `poll_participations` table. */
@Entity
@Table(name = "poll_participations")
public class PollParticipation extends BaseEntity {

    @Column(name = "poll_id", length = 36, nullable = false)
    private String pollId;

    @Column(name = "user_id", length = 36, nullable = false)
    private String userId;

    public String getPollId() {
        return pollId;
    }

    public void setPollId(String pollId) {
        this.pollId = pollId;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }
}
