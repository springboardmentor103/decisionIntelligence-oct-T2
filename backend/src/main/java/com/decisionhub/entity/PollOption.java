package com.decisionhub.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Maps the `poll_options` table. */
@Entity
@Table(name = "poll_options")
public class PollOption extends BaseEntity {

    @Column(name = "poll_id", length = 36, nullable = false)
    private String pollId;

    @Column(name = "decision_option_id", length = 36)
    private String decisionOptionId;

    @Column(name = "label", length = 200, nullable = false)
    private String label;

    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    public String getPollId() {
        return pollId;
    }

    public void setPollId(String pollId) {
        this.pollId = pollId;
    }

    public String getDecisionOptionId() {
        return decisionOptionId;
    }

    public void setDecisionOptionId(String decisionOptionId) {
        this.decisionOptionId = decisionOptionId;
    }

    public String getLabel() {
        return label;
    }

    public void setLabel(String label) {
        this.label = label;
    }

    public int getDisplayOrder() {
        return displayOrder;
    }

    public void setDisplayOrder(int displayOrder) {
        this.displayOrder = displayOrder;
    }
}
