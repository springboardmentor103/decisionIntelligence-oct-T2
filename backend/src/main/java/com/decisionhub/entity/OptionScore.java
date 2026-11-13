package com.decisionhub.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Maps the `option_scores` table. */
@Entity
@Table(name = "option_scores")
public class OptionScore extends BaseEntity {

    @Column(name = "option_id", length = 36, nullable = false)
    private String optionId;

    @Column(name = "criterion_id", length = 36, nullable = false)
    private String criterionId;

    @Column(name = "score", nullable = false)
    private int score;

    public String getOptionId() {
        return optionId;
    }

    public void setOptionId(String optionId) {
        this.optionId = optionId;
    }

    public String getCriterionId() {
        return criterionId;
    }

    public void setCriterionId(String criterionId) {
        this.criterionId = criterionId;
    }

    public int getScore() {
        return score;
    }

    public void setScore(int score) {
        this.score = score;
    }
}
