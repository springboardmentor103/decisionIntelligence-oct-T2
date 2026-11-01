package com.decisionhub.dto;

import java.time.LocalDateTime;
import java.util.List;

/** Safe view of a user. Never contains the password hash. */
public record UserResponse(
        String id,
        String fullName,
        String email,
        List<String> roles,
        String avatarUrl,
        String bio,
        String interests,
        String preferredCategories,
        LocalDateTime createdAt) {
}
