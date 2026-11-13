package com.decisionhub.controller;

import com.decisionhub.dto.ApiResponse;
import com.decisionhub.dto.DecisionDtos.CreateDecisionRequest;
import com.decisionhub.dto.DecisionDtos.DecisionResponse;
import com.decisionhub.dto.DecisionDtos.OptionRequest;
import com.decisionhub.dto.DecisionDtos.OptionResponse;
import com.decisionhub.dto.DecisionDtos.StatusRequest;
import com.decisionhub.dto.DecisionDtos.UpdateDecisionRequest;
import com.decisionhub.service.DecisionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Decision boards and their options. Every call needs a logged-in user (JWT). */
@RestController
@RequestMapping("/api/decisions")
public class DecisionController {

    private final DecisionService decisionService;

    public DecisionController(DecisionService decisionService) {
        this.decisionService = decisionService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<DecisionResponse> create(Authentication authentication,
                                                @Valid @RequestBody CreateDecisionRequest request) {
        return ApiResponse.ok("Decision created", decisionService.create(authentication.getName(), request));
    }

    @GetMapping
    public ApiResponse<List<DecisionResponse>> list(Authentication authentication,
                                                    @RequestParam(required = false) String scope,
                                                    @RequestParam(required = false) String category,
                                                    @RequestParam(required = false) String status,
                                                    @RequestParam(required = false) String q) {
        return ApiResponse.ok(decisionService.list(authentication.getName(), scope, category, status, q));
    }

    @GetMapping("/saved")
    public ApiResponse<List<DecisionResponse>> saved(Authentication authentication) {
        return ApiResponse.ok(decisionService.listSaved(authentication.getName()));
    }

    @GetMapping("/{id}")
    public ApiResponse<DecisionResponse> get(Authentication authentication, @PathVariable String id) {
        return ApiResponse.ok(decisionService.get(authentication.getName(), id));
    }

    @PutMapping("/{id}")
    public ApiResponse<DecisionResponse> update(Authentication authentication, @PathVariable String id,
                                                @Valid @RequestBody UpdateDecisionRequest request) {
        return ApiResponse.ok("Decision updated", decisionService.update(authentication.getName(), id, request));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(Authentication authentication, @PathVariable String id) {
        decisionService.delete(authentication.getName(), id);
        return ApiResponse.ok("Decision deleted", null);
    }

    @PatchMapping("/{id}/status")
    public ApiResponse<DecisionResponse> changeStatus(Authentication authentication, @PathVariable String id,
                                                      @Valid @RequestBody StatusRequest request) {
        return ApiResponse.ok("Status updated",
                decisionService.changeStatus(authentication.getName(), id, request.status()));
    }

    @PostMapping("/{id}/save")
    public ApiResponse<Void> save(Authentication authentication, @PathVariable String id) {
        decisionService.save(authentication.getName(), id);
        return ApiResponse.ok("Decision saved", null);
    }

    @DeleteMapping("/{id}/save")
    public ApiResponse<Void> unsave(Authentication authentication, @PathVariable String id) {
        decisionService.unsave(authentication.getName(), id);
        return ApiResponse.ok("Decision removed from saved", null);
    }

    @PostMapping("/{id}/options")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<OptionResponse> addOption(Authentication authentication, @PathVariable String id,
                                                 @Valid @RequestBody OptionRequest request) {
        return ApiResponse.ok("Option added", decisionService.addOption(authentication.getName(), id, request));
    }

    @PutMapping("/{id}/options/{optionId}")
    public ApiResponse<OptionResponse> updateOption(Authentication authentication, @PathVariable String id,
                                                    @PathVariable String optionId,
                                                    @Valid @RequestBody OptionRequest request) {
        return ApiResponse.ok("Option updated",
                decisionService.updateOption(authentication.getName(), id, optionId, request));
    }

    @DeleteMapping("/{id}/options/{optionId}")
    public ApiResponse<Void> deleteOption(Authentication authentication, @PathVariable String id,
                                          @PathVariable String optionId) {
        decisionService.deleteOption(authentication.getName(), id, optionId);
        return ApiResponse.ok("Option deleted", null);
    }
}
