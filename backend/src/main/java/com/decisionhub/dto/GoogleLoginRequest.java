package com.decisionhub.dto;

import jakarta.validation.constraints.NotBlank;

/** Body of POST /api/auth/google. idToken is the "credential" Google gives the browser after the user picks an account. */
public record GoogleLoginRequest(
        @NotBlank(message = "Google token is required")
        String idToken) {
}
