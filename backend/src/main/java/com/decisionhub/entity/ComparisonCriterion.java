package com.decisionhub.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Maps the `comparison_criteria` table. */
@Entity
@Table(name = "comparison_criteria")
public class ComparisonCriterion extends BaseEntity {

    @Column(name = "decision_id", length = 36, nullable = false)
    private String decisionId;

    @Column(name = "name", length = 100, nullable = false)
    private String name;

    @Column(name = "criterion_type", length = 20, nullable = false)
    private String criterionType;

    @Column(name = "weight", nullable = false)
    private int weight;

    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    public String getDecisionId() {
        return decisionId;
    }

    public void setDecisionId(String decisionId) {
        this.decisionId = decisionId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getCriterionType() {
        return criterionType;
    }

    public void setCriterionType(String criterionType) {
        this.criterionType = criterionType;
    }

    public int getWeight() {
        return weight;
    }

    public void setWeight(int weight) {
        this.weight = weight;
    }

    public int getDisplayOrder() {
        return displayOrder;
    }

    public void setDisplayOrder(int displayOrder) {
        this.displayOrder = displayOrder;
    }
}
