package com.decisionhub.controller;

import com.decisionhub.dto.ApiResponse;
import com.decisionhub.dto.ModerationDtos.AuditLogResponse;
import com.decisionhub.dto.ModerationDtos.ReportCommentRequest;
import com.decisionhub.dto.ModerationDtos.ReportResponse;
import com.decisionhub.dto.ModerationDtos.ResolveReportRequest;
import com.decisionhub.service.ModerationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Report a comment, review reports, and read the audit log. */
@RestController
@RequestMapping("/api")
public class ModerationController {

    private final ModerationService moderationService;

    public ModerationController(ModerationService moderationService) {
        this.moderationService = moderationService;
    }

    @PostMapping("/comments/{commentId}/report")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<ReportResponse> report(Authentication authentication, @PathVariable String commentId,
                                              @Valid @RequestBody ReportCommentRequest request) {
        return ApiResponse.ok("Report sent to the moderators",
                moderationService.report(authentication.getName(), commentId, request));
    }

    /** Only reports the caller may moderate are returned (empty for normal members). */
    @GetMapping("/moderation/reports")
    public ApiResponse<List<ReportResponse>> reports(Authentication authentication,
                                                     @RequestParam(required = false) String status) {
        return ApiResponse.ok(moderationService.listReports(authentication.getName(), status));
    }

    @PostMapping("/moderation/reports/{reportId}/resolve")
    public ApiResponse<ReportResponse> resolve(Authentication authentication, @PathVariable String reportId,
                                               @Valid @RequestBody ResolveReportRequest request) {
        return ApiResponse.ok("Report handled", moderationService.resolve(authentication.getName(), reportId, request));
    }

    @GetMapping("/admin/audit-logs")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<List<AuditLogResponse>> auditLogs(@RequestParam(required = false) String action) {
        return ApiResponse.ok(moderationService.auditLogs(action));
    }
}
