package com.decisionhub.controller;

import com.decisionhub.dto.ApiResponse;
import com.decisionhub.dto.ModerationDtos.AdminUserResponse;
import com.decisionhub.dto.ModerationDtos.ChangeUserRoleRequest;
import com.decisionhub.service.AdminUserService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Admin only: list users and change their account role. */
@RestController
@RequestMapping("/api/admin/users")
@PreAuthorize("hasRole('ADMIN')")
public class AdminUserController {

    private final AdminUserService adminUserService;

    public AdminUserController(AdminUserService adminUserService) {
        this.adminUserService = adminUserService;
    }

    @GetMapping
    public ApiResponse<List<AdminUserResponse>> list() {
        return ApiResponse.ok(adminUserService.listUsers());
    }

    @PatchMapping("/{userId}/role")
    public ApiResponse<AdminUserResponse> changeRole(Authentication authentication, @PathVariable String userId,
                                                     @Valid @RequestBody ChangeUserRoleRequest request) {
        return ApiResponse.ok("Role updated", adminUserService.changeRole(authentication.getName(), userId, request));
    }
}
