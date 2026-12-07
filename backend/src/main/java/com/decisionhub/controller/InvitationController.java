package com.decisionhub.controller;

import com.decisionhub.dto.ApiResponse;
import com.decisionhub.dto.InvitationDtos.InvitationResponse;
import com.decisionhub.dto.InvitationDtos.InviteRequest;
import com.decisionhub.service.InvitationService;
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

/** Invite friends to vote on a decision, or people to join a community. */
@RestController
@RequestMapping("/api")
public class InvitationController {

    private final InvitationService invitationService;

    public InvitationController(InvitationService invitationService) {
        this.invitationService = invitationService;
    }

    @PostMapping("/decisions/{decisionId}/invitations")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<InvitationResponse> inviteToDecision(Authentication authentication, @PathVariable String decisionId,
                                                            @Valid @RequestBody InviteRequest request) {
        return ApiResponse.ok("Invitation sent",
                invitationService.inviteToDecision(authentication.getName(), decisionId, request.email()));
    }

    @GetMapping("/decisions/{decisionId}/invitations")
    public ApiResponse<List<InvitationResponse>> listForDecision(Authentication authentication, @PathVariable String decisionId) {
        return ApiResponse.ok(invitationService.listForDecision(authentication.getName(), decisionId));
    }

    @DeleteMapping("/decisions/{decisionId}/invitations/{invitationId}")
    public ApiResponse<Void> cancel(Authentication authentication, @PathVariable String decisionId,
                                    @PathVariable String invitationId) {
        invitationService.cancelDecisionInvitation(authentication.getName(), decisionId, invitationId);
        return ApiResponse.ok("Invitation cancelled", null);
    }

    @PostMapping("/communities/{communityId}/invitations")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<InvitationResponse> inviteToCommunity(Authentication authentication, @PathVariable String communityId,
                                                             @Valid @RequestBody InviteRequest request) {
        return ApiResponse.ok("Invitation sent",
                invitationService.inviteToCommunity(authentication.getName(), communityId, request.email()));
    }

    /** My pending invitations (decisions and communities). */
    @GetMapping("/invitations/me")
    public ApiResponse<List<InvitationResponse>> mine(Authentication authentication) {
        return ApiResponse.ok(invitationService.mine(authentication.getName()));
    }

    /** kind = decisions | communities */
    @PostMapping("/invitations/{kind}/{invitationId}/accept")
    public ApiResponse<InvitationResponse> accept(Authentication authentication, @PathVariable String kind,
                                                  @PathVariable String invitationId) {
        return ApiResponse.ok("Invitation accepted",
                invitationService.respond(authentication.getName(), kind, invitationId, true));
    }

    @PostMapping("/invitations/{kind}/{invitationId}/decline")
    public ApiResponse<InvitationResponse> decline(Authentication authentication, @PathVariable String kind,
                                                   @PathVariable String invitationId) {
        return ApiResponse.ok("Invitation declined",
                invitationService.respond(authentication.getName(), kind, invitationId, false));
    }
}
