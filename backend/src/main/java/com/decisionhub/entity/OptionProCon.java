package com.decisionhub.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Maps the `option_pros_cons` table. */
@Entity
@Table(name = "option_pros_cons")
public class OptionProCon extends BaseEntity {

    @Column(name = "option_id", length = 36, nullable = false)
    private String optionId;

    @Column(name = "kind", length = 10, nullable = false)
    private String kind;

    @Column(name = "content", length = 500, nullable = false)
    private String content;

    public String getOptionId() {
        return optionId;
    }

    public void setOptionId(String optionId) {
        this.optionId = optionId;
    }

    public String getKind() {
        return kind;
    }

    public void setKind(String kind) {
        this.kind = kind;
    }

    public String getContent() {
        return content;
    }

    public void setContent(String content) {
        this.content = content;
    }
}
