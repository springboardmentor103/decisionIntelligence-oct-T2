package com.decisionhub.entity;

import com.decisionhub.enums.RoleName;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Maps the `roles` table. Rows are created by the V2 migration. */
@Entity
@Table(name = "roles")
public class Role {

    @Id
    @Column(name = "id", length = 36, nullable = false, updatable = false)
    private String id;

    @Enumerated(EnumType.STRING)
    @Column(name = "name", length = 30, nullable = false, unique = true)
    private RoleName name;

    protected Role() {
    }

    public String getId() {
        return id;
    }

    public RoleName getName() {
        return name;
    }
}
