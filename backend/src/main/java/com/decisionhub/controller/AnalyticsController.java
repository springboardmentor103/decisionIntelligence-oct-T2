package com.decisionhub.controller;

import com.decisionhub.dto.AnalyticsDtos.CommunityAnalytics;
import com.decisionhub.dto.AnalyticsDtos.DecisionAnalytics;
import com.decisionhub.dto.AnalyticsDtos.MyAnalytics;
import com.decisionhub.dto.AnalyticsDtos.PlatformAnalytics;
import com.decisionhub.dto.ApiResponse;
import com.decisionhub.service.AnalyticsService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Analytics APIs: my activity, one decision, one community, and the whole platform. */
@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/me")
    public ApiResponse<MyAnalytics> mine(Authentication authentication) {
        return ApiResponse.ok(analyticsService.mine(authentication.getName()));
    }

    @GetMapping("/decisions/{decisionId}")
    public ApiResponse<DecisionAnalytics> decision(Authentication authentication, @PathVariable String decisionId) {
        return ApiResponse.ok(analyticsService.decision(authentication.getName(), decisionId));
    }

    @GetMapping("/communities/{communityId}")
    public ApiResponse<CommunityAnalytics> community(Authentication authentication, @PathVariable String communityId) {
        return ApiResponse.ok(analyticsService.community(authentication.getName(), communityId));
    }

    @GetMapping("/platform")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<PlatformAnalytics> platform() {
        return ApiResponse.ok(analyticsService.platform());
    }
}
