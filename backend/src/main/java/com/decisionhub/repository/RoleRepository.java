package com.decisionhub.repository;

import com.decisionhub.entity.Role;
import com.decisionhub.enums.RoleName;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface RoleRepository extends JpaRepository<Role, String> {

    Optional<Role> findByName(RoleName name);
}
