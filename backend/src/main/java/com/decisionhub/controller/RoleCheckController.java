package com.decisionhub.controller;

import com.decisionhub.dto.ApiResponse;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/** Small endpoints that prove role-based access works. Real admin features come in later phases. */
@RestController
public class RoleCheckController {

    @GetMapping("/api/admin/ping")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<Map<String, String>> adminPing(Authentication authentication) {
        return ApiResponse.ok("Admin access granted", Map.of("user", authentication.getName(), "area", "admin"));
    }

    @GetMapping("/api/moderator/ping")
    @PreAuthorize("hasAnyRole('MODERATOR', 'ADMIN')")
    public ApiResponse<Map<String, String>> moderatorPing(Authentication authentication) {
        return ApiResponse.ok("Moderator access granted", Map.of("user", authentication.getName(), "area", "moderator"));
    }
}
