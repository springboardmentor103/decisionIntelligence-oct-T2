package com.decisionhub.dto;

import jakarta.validation.constraints.NotBlank;

import java.time.LocalDateTime;

public final class AccountDtos {
    private AccountDtos() {
    }

    public record VotingHistoryItem(String pollId, String pollQuestion, String pollStatus, String decisionId,
                                    String decisionTitle, LocalDateTime votedAt) {
    }

    /** confirmation must be the word DELETE; password is required only for accounts that have one (not Google-only). */
    public record DeactivateAccountRequest(@NotBlank(message = "Type DELETE to confirm") String confirmation, String password) {
    }
}
