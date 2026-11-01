package com.decisionhub.dto;

import jakarta.validation.constraints.Size;

/** All fields are optional. A null field is left unchanged. */
public record UpdateProfileRequest(
        @Size(max = 150, message = "Full name must be at most 150 characters")
        String fullName,

        @Size(max = 500, message = "Bio must be at most 500 characters")
        String bio,

        @Size(max = 500, message = "Interests must be at most 500 characters")
        String interests,

        @Size(max = 255, message = "Preferred categories must be at most 255 characters")
        String preferredCategories) {
}
