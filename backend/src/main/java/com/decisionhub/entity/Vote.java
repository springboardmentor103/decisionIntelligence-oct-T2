package com.decisionhub.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Maps the `votes` table. */
@Entity
@Table(name = "votes")
public class Vote extends BaseEntity {

    @Column(name = "poll_id", length = 36, nullable = false)
    private String pollId;

    @Column(name = "poll_option_id", length = 36, nullable = false)
    private String pollOptionId;

    @Column(name = "user_id", length = 36)
    private String userId;

    @Column(name = "rating")
    private Integer rating;

    public String getPollId() {
        return pollId;
    }

    public void setPollId(String pollId) {
        this.pollId = pollId;
    }

    public String getPollOptionId() {
        return pollOptionId;
    }

    public void setPollOptionId(String pollOptionId) {
        this.pollOptionId = pollOptionId;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }

    public Integer getRating() {
        return rating;
    }

    public void setRating(Integer rating) {
        this.rating = rating;
    }
}
