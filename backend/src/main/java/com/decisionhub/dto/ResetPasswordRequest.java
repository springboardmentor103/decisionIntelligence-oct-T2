package com.decisionhub.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/** Body of POST /api/auth/reset-password. The token is the one from the emailed link. */
public record ResetPasswordRequest(
        @NotBlank(message = "Reset token is required")
        String token,

        @NotBlank(message = "New password is required")
        @Pattern(
                regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,72}$",
                message = "Password must be 8-72 characters with an uppercase letter, a lowercase letter and a digit")
        String newPassword,

        @NotBlank(message = "Please confirm your new password")
        String confirmPassword) {
}
