package com.decisionhub.controller;

import com.decisionhub.dto.AccountDtos.DeactivateAccountRequest;
import com.decisionhub.dto.AccountDtos.VotingHistoryItem;
import com.decisionhub.dto.ApiResponse;
import com.decisionhub.service.AccountService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users/me")
public class AccountController {

    private final AccountService accountService;

    public AccountController(AccountService accountService) {
        this.accountService = accountService;
    }

    @GetMapping("/voting-history")
    public ApiResponse<List<VotingHistoryItem>> votingHistory(Authentication authentication) {
        return ApiResponse.ok(accountService.votingHistory(authentication.getName()));
    }

    @PostMapping("/deactivate")
    public ApiResponse<Void> deactivate(Authentication authentication, @Valid @RequestBody DeactivateAccountRequest request) {
        accountService.deactivate(authentication.getName(), request);
        return ApiResponse.ok("Account deactivated", null);
    }
}
