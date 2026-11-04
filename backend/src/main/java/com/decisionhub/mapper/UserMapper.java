package com.decisionhub.mapper;

import com.decisionhub.dto.UserResponse;
import com.decisionhub.entity.Role;
import com.decisionhub.entity.User;
import com.decisionhub.entity.UserProfile;

import java.util.Comparator;
import java.util.List;

public final class UserMapper {

    private UserMapper() {
    }

    /** The profile may be null for users that have none yet. */
    public static UserResponse toResponse(User user, UserProfile profile) {
        List<String> roles = user.getRoles().stream()
                .map(Role::getName)
                .map(Enum::name)
                .sorted(Comparator.naturalOrder())
                .toList();
        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                roles,
                profile == null ? null : profile.getAvatarUrl(),
                profile == null ? null : profile.getBio(),
                profile == null ? null : profile.getInterests(),
                profile == null ? null : profile.getPreferredCategories(),
                user.getCreatedAt());
    }
}
