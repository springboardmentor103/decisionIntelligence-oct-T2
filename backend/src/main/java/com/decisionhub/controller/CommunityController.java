package com.decisionhub.controller;

import com.decisionhub.dto.ApiResponse;
import com.decisionhub.dto.CommunityDtos.CommunityResponse;
import com.decisionhub.dto.CommunityDtos.CreateCommunityRequest;
import com.decisionhub.dto.CommunityDtos.MemberResponse;
import com.decisionhub.dto.DecisionDtos.DecisionResponse;
import com.decisionhub.service.CommunityService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Communities: create, browse, join, leave, members and shared decisions. */
@RestController
@RequestMapping("/api/communities")
public class CommunityController {

    private final CommunityService communityService;

    public CommunityController(CommunityService communityService) {
        this.communityService = communityService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<CommunityResponse> create(Authentication authentication,
                                                 @Valid @RequestBody CreateCommunityRequest request) {
        return ApiResponse.ok("Community created", communityService.create(authentication.getName(), request));
    }

    @GetMapping
    public ApiResponse<List<CommunityResponse>> list(Authentication authentication,
                                                     @RequestParam(required = false) String scope,
                                                     @RequestParam(required = false) String category,
                                                     @RequestParam(required = false) String q) {
        return ApiResponse.ok(communityService.list(authentication.getName(), scope, category, q));
    }

    @GetMapping("/{id}")
    public ApiResponse<CommunityResponse> get(Authentication authentication, @PathVariable String id) {
        return ApiResponse.ok(communityService.get(authentication.getName(), id));
    }

    @PostMapping("/{id}/join")
    public ApiResponse<CommunityResponse> join(Authentication authentication, @PathVariable String id) {
        return ApiResponse.ok("You joined the community", communityService.join(authentication.getName(), id));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(Authentication authentication, @PathVariable String id) {
        communityService.delete(authentication.getName(), id);
        return ApiResponse.ok("Community deleted", null);
    }

    @DeleteMapping("/{id}/leave")
    public ApiResponse<Void> leave(Authentication authentication, @PathVariable String id) {
        communityService.leave(authentication.getName(), id);
        return ApiResponse.ok("You left the community", null);
    }

    @GetMapping("/{id}/members")
    public ApiResponse<List<MemberResponse>> members(Authentication authentication, @PathVariable String id) {
        return ApiResponse.ok(communityService.members(authentication.getName(), id));
    }

    @GetMapping("/{id}/decisions")
    public ApiResponse<List<DecisionResponse>> decisions(Authentication authentication, @PathVariable String id) {
        return ApiResponse.ok(communityService.decisions(authentication.getName(), id));
    }
}
