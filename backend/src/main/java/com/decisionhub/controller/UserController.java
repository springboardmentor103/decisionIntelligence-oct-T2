package com.decisionhub.controller;

import com.decisionhub.dto.ApiResponse;
import com.decisionhub.dto.ChangePasswordRequest;
import com.decisionhub.dto.UpdateProfileRequest;
import com.decisionhub.dto.UserResponse;
import com.decisionhub.service.UserService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    /** Authentication.getName() is the email taken from the JWT. */
    @GetMapping("/me")
    public ApiResponse<UserResponse> me(Authentication authentication) {
        return ApiResponse.ok(userService.getCurrentUser(authentication.getName()));
    }

    @PutMapping("/me")
    public ApiResponse<UserResponse> updateMe(Authentication authentication,
                                              @Valid @RequestBody UpdateProfileRequest request) {
        return ApiResponse.ok("Profile updated", userService.updateProfile(authentication.getName(), request));
    }

    /** Changes the logged-in user's password. The user must log in again afterwards. */
    @PutMapping("/me/password")
    public ApiResponse<Void> changePassword(Authentication authentication,
                                            @Valid @RequestBody ChangePasswordRequest request) {
        userService.changePassword(authentication.getName(), request);
        return ApiResponse.ok("Password changed. Please log in again.", null);
    }
}
