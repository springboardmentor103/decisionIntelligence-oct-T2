package com.decisionhub.controller;

import com.decisionhub.dto.ApiResponse;
import com.decisionhub.dto.CommunityDtos.MemberResponse;
import com.decisionhub.dto.ModerationDtos.ChangeMemberRoleRequest;
import com.decisionhub.service.CommunityAdminService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Member management inside a community (change a member's role, remove a member). */
@RestController
@RequestMapping("/api/communities")
public class CommunityAdminController {

    private final CommunityAdminService adminService;

    public CommunityAdminController(CommunityAdminService adminService) {
        this.adminService = adminService;
    }

    @PatchMapping("/{communityId}/members/{userId}/role")
    public ApiResponse<MemberResponse> changeRole(Authentication authentication, @PathVariable String communityId,
                                                  @PathVariable String userId,
                                                  @Valid @RequestBody ChangeMemberRoleRequest request) {
        return ApiResponse.ok("Role updated",
                adminService.changeRole(authentication.getName(), communityId, userId, request));
    }

    @DeleteMapping("/{communityId}/members/{userId}")
    public ApiResponse<Void> remove(Authentication authentication, @PathVariable String communityId,
                                    @PathVariable String userId) {
        adminService.removeMember(authentication.getName(), communityId, userId);
        return ApiResponse.ok("Member removed", null);
    }
}
