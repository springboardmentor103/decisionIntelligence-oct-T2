package com.decisionhub.controller;

import com.decisionhub.dto.ApiResponse;
import com.decisionhub.dto.FeedbackDtos.*;
import com.decisionhub.service.FeedbackService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class FeedbackController {

    private final FeedbackService feedbackService;

    public FeedbackController(FeedbackService feedbackService) {
        this.feedbackService = feedbackService;
    }

    @PostMapping("/feedback")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<FeedbackResponse> create(Authentication authentication, @Valid @RequestBody CreateFeedbackRequest request) {
        return ApiResponse.ok("Thanks for your feedback", feedbackService.create(authentication.getName(), request));
    }

    @GetMapping("/feedback/mine")
    public ApiResponse<List<FeedbackResponse>> mine(Authentication authentication) {
        return ApiResponse.ok(feedbackService.mine(authentication.getName()));
    }

    @GetMapping("/admin/feedback")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<FeedbackSummary> adminList(@RequestParam(required = false) String status) {
        return ApiResponse.ok(feedbackService.adminList(status));
    }

    @PutMapping("/admin/feedback/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<FeedbackResponse> update(@PathVariable String id, @Valid @RequestBody UpdateFeedbackRequest request) {
        return ApiResponse.ok("Feedback updated", feedbackService.update(id, request));
    }
}
