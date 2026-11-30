package com.decisionhub.service;

import com.decisionhub.dto.ModerationDtos.AdminUserResponse;
import com.decisionhub.dto.ModerationDtos.ChangeUserRoleRequest;
import com.decisionhub.entity.Role;
import com.decisionhub.entity.User;
import com.decisionhub.enums.NotificationType;
import com.decisionhub.enums.RoleName;
import com.decisionhub.exception.BadRequestException;
import com.decisionhub.exception.ResourceNotFoundException;
import com.decisionhub.repository.RoleRepository;
import com.decisionhub.repository.UserRepository;
import com.decisionhub.util.EnumParser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;

/** Site admins can see all users and make someone a moderator or admin (no SQL needed). */
@Service
public class AdminUserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final NotificationService notifications;
    private final AuditService audit;
    private final CurrentUserService currentUser;

    public AdminUserService(UserRepository userRepository,
                            RoleRepository roleRepository,
                            NotificationService notifications,
                            AuditService audit,
                            CurrentUserService currentUser) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.notifications = notifications;
        this.audit = audit;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public List<AdminUserResponse> listUsers() {
        return userRepository.findAll().stream()
                .sorted(Comparator.comparing(User::getCreatedAt).reversed())
                .map(this::toResponse)
                .toList();
    }

    /** Sets the account role: USER, MODERATOR or ADMIN. Every account always keeps the USER role. */
    @Transactional
    public AdminUserResponse changeRole(String email, String targetUserId, ChangeUserRoleRequest request) {
        User actor = currentUser.require(email);
        RoleName wanted = EnumParser.parse(RoleName.class, request.role(), "role");
        User target = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (actor.getId().equals(target.getId()) && wanted != RoleName.ADMIN) {
            throw new BadRequestException("You cannot remove your own admin access");
        }

        target.getRoles().clear();
        target.getRoles().add(findRole(RoleName.USER));
        if (wanted != RoleName.USER) {
            target.getRoles().add(findRole(wanted));
        }
        target = userRepository.save(target);

        notifications.notify(target.getId(), NotificationType.ROLE_CHANGED,
                "Your account role changed", "Your role is now " + wanted
                        + ". Log out and log in again to use it.", "/profile");
        audit.log(actor.getId(), "USER_ROLE_CHANGED", "USER", target.getId(),
                target.getEmail() + " is now " + wanted);
        return toResponse(target);
    }

    private Role findRole(RoleName name) {
        return roleRepository.findByName(name)
                .orElseThrow(() -> new IllegalStateException("Role " + name + " is missing from the database"));
    }

    private AdminUserResponse toResponse(User user) {
        List<String> names = user.getRoles().stream().map(r -> r.getName().name()).sorted().toList();
        return new AdminUserResponse(user.getId(), user.getEmail(), user.getFullName(),
                user.getAuthProvider(), names, user.getCreatedAt());
    }
}
