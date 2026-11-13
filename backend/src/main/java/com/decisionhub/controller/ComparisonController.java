package com.decisionhub.controller;

import com.decisionhub.dto.ApiResponse;
import com.decisionhub.dto.ComparisonDtos.ComparisonResponse;
import com.decisionhub.dto.ComparisonDtos.CriterionRequest;
import com.decisionhub.dto.ComparisonDtos.CriterionResponse;
import com.decisionhub.dto.ComparisonDtos.ProConRequest;
import com.decisionhub.dto.ComparisonDtos.ProConResponse;
import com.decisionhub.dto.ComparisonDtos.ScoreView;
import com.decisionhub.dto.ComparisonDtos.ScoresRequest;
import com.decisionhub.service.ComparisonService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Option comparison: criteria, scores, pros and cons, and the ranking of a decision's options. */
@RestController
@RequestMapping("/api/decisions/{decisionId}")
public class ComparisonController {

    private final ComparisonService comparisonService;

    public ComparisonController(ComparisonService comparisonService) {
        this.comparisonService = comparisonService;
    }

    @GetMapping("/criteria")
    public ApiResponse<List<CriterionResponse>> listCriteria(Authentication authentication,
                                                             @PathVariable String decisionId) {
        return ApiResponse.ok(comparisonService.listCriteria(authentication.getName(), decisionId));
    }

    @PostMapping("/criteria")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<CriterionResponse> addCriterion(Authentication authentication,
                                                       @PathVariable String decisionId,
                                                       @Valid @RequestBody CriterionRequest request) {
        return ApiResponse.ok("Criterion added",
                comparisonService.addCriterion(authentication.getName(), decisionId, request));
    }

    @PostMapping("/criteria/defaults")
    public ApiResponse<List<CriterionResponse>> addDefaults(Authentication authentication,
                                                            @PathVariable String decisionId) {
        return ApiResponse.ok("Default criteria added",
                comparisonService.addDefaultCriteria(authentication.getName(), decisionId));
    }

    @PutMapping("/criteria/{criterionId}")
    public ApiResponse<CriterionResponse> updateCriterion(Authentication authentication,
                                                          @PathVariable String decisionId,
                                                          @PathVariable String criterionId,
                                                          @Valid @RequestBody CriterionRequest request) {
        return ApiResponse.ok("Criterion updated",
                comparisonService.updateCriterion(authentication.getName(), decisionId, criterionId, request));
    }

    @DeleteMapping("/criteria/{criterionId}")
    public ApiResponse<Void> deleteCriterion(Authentication authentication, @PathVariable String decisionId,
                                             @PathVariable String criterionId) {
        comparisonService.deleteCriterion(authentication.getName(), decisionId, criterionId);
        return ApiResponse.ok("Criterion deleted", null);
    }

    @PutMapping("/options/{optionId}/scores")
    public ApiResponse<List<ScoreView>> setScores(Authentication authentication, @PathVariable String decisionId,
                                                  @PathVariable String optionId,
                                                  @Valid @RequestBody ScoresRequest request) {
        return ApiResponse.ok("Scores saved",
                comparisonService.setScores(authentication.getName(), decisionId, optionId, request));
    }

    @PostMapping("/options/{optionId}/pros-cons")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<ProConResponse> addProCon(Authentication authentication, @PathVariable String decisionId,
                                                 @PathVariable String optionId,
                                                 @Valid @RequestBody ProConRequest request) {
        return ApiResponse.ok("Added",
                comparisonService.addProCon(authentication.getName(), decisionId, optionId, request));
    }

    @DeleteMapping("/options/{optionId}/pros-cons/{itemId}")
    public ApiResponse<Void> deleteProCon(Authentication authentication, @PathVariable String decisionId,
                                          @PathVariable String optionId, @PathVariable String itemId) {
        comparisonService.deleteProCon(authentication.getName(), decisionId, optionId, itemId);
        return ApiResponse.ok("Deleted", null);
    }

    @GetMapping("/comparison")
    public ApiResponse<ComparisonResponse> compare(Authentication authentication, @PathVariable String decisionId) {
        return ApiResponse.ok(comparisonService.compare(authentication.getName(), decisionId));
    }
}
