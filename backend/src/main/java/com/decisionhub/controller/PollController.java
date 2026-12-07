package com.decisionhub.controller;

import com.decisionhub.dto.ApiResponse;
import com.decisionhub.dto.PollDtos.CreatePollRequest;
import com.decisionhub.dto.PollDtos.PollOverviewItem;
import com.decisionhub.dto.PollDtos.PollResponse;
import com.decisionhub.dto.PollDtos.ResultsResponse;
import com.decisionhub.dto.PollDtos.VoteRequest;
import com.decisionhub.service.PollOverviewService;
import com.decisionhub.service.PollService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Polls, voting and live results. */
@RestController
@RequestMapping("/api")
public class PollController {

    private final PollService pollService;
    private final PollOverviewService pollOverviewService;

    public PollController(PollService pollService, PollOverviewService pollOverviewService) {
        this.pollService = pollService;
        this.pollOverviewService = pollOverviewService;
    }

    /** Every poll the logged-in user can see, newest first, each with its decision title. */
    @GetMapping("/polls")
    public ApiResponse<List<PollOverviewItem>> all(Authentication authentication) {
        return ApiResponse.ok(pollOverviewService.all(authentication.getName()));
    }

    @PostMapping("/decisions/{decisionId}/polls")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<PollResponse> create(Authentication authentication, @PathVariable String decisionId,
                                            @Valid @RequestBody CreatePollRequest request) {
        return ApiResponse.ok("Poll created", pollService.create(authentication.getName(), decisionId, request));
    }

    @GetMapping("/decisions/{decisionId}/polls")
    public ApiResponse<List<PollResponse>> listForDecision(Authentication authentication,
                                                           @PathVariable String decisionId) {
        return ApiResponse.ok(pollService.listForDecision(authentication.getName(), decisionId));
    }

    @GetMapping("/polls/{pollId}")
    public ApiResponse<PollResponse> get(Authentication authentication, @PathVariable String pollId) {
        return ApiResponse.ok(pollService.get(authentication.getName(), pollId));
    }

    @PostMapping("/polls/{pollId}/votes")
    public ApiResponse<ResultsResponse> vote(Authentication authentication, @PathVariable String pollId,
                                             @Valid @RequestBody VoteRequest request) {
        return ApiResponse.ok("Vote recorded", pollService.vote(authentication.getName(), pollId, request));
    }

    @GetMapping("/polls/{pollId}/results")
    public ApiResponse<ResultsResponse> results(Authentication authentication, @PathVariable String pollId) {
        return ApiResponse.ok(pollService.results(authentication.getName(), pollId));
    }

    @PostMapping("/polls/{pollId}/close")
    public ApiResponse<PollResponse> close(Authentication authentication, @PathVariable String pollId) {
        return ApiResponse.ok("Poll closed", pollService.close(authentication.getName(), pollId));
    }

    @DeleteMapping("/polls/{pollId}")
    public ApiResponse<Void> delete(Authentication authentication, @PathVariable String pollId) {
        pollService.delete(authentication.getName(), pollId);
        return ApiResponse.ok("Poll deleted", null);
    }
}
