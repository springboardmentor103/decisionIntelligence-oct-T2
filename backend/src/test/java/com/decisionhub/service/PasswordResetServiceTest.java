package com.decisionhub.service;

import com.decisionhub.dto.ResetPasswordRequest;
import com.decisionhub.entity.PasswordResetToken;
import com.decisionhub.entity.User;
import com.decisionhub.exception.BadRequestException;
import com.decisionhub.repository.PasswordResetTokenRepository;
import com.decisionhub.repository.RefreshTokenRepository;
import com.decisionhub.repository.UserRepository;
import com.decisionhub.util.TokenHashUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class PasswordResetServiceTest {

    private UserRepository userRepository;
    private PasswordResetTokenRepository tokenRepository;
    private RefreshTokenRepository refreshTokenRepository;
    private MailService mailService;
    private final PasswordEncoder encoder = new BCryptPasswordEncoder(4);
    private PasswordResetService service;
    private User user;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        tokenRepository = mock(PasswordResetTokenRepository.class);
        refreshTokenRepository = mock(RefreshTokenRepository.class);
        mailService = mock(MailService.class);
        service = new PasswordResetService(userRepository, tokenRepository, refreshTokenRepository,
                encoder, mailService, "https://app.example.com/", 30);

        user = new User();
        user.setEmail("asha@example.com");
        user.setFullName("Asha Rao");
        user.setPasswordHash(encoder.encode("OldPassw0rd"));
    }

    private PasswordResetToken tokenFor(String raw, LocalDateTime expiresAt, boolean used) {
        PasswordResetToken token = new PasswordResetToken();
        token.setUser(user);
        token.setTokenHash(TokenHashUtil.sha256Hex(raw));
        token.setExpiresAt(expiresAt);
        token.setUsed(used);
        return token;
    }

    @Test
    void unknownEmailDoesNothingAndDoesNotFail() {
        when(userRepository.findByEmail("nobody@example.com")).thenReturn(Optional.empty());

        service.requestReset("  Nobody@Example.com ");

        verify(tokenRepository, never()).save(any());
        verify(mailService, never()).sendPasswordReset(anyString(), any(), anyString(), anyLong());
    }

    @Test
    void knownEmailStoresOnlyTheHashAndEmailsTheLink() {
        when(userRepository.findByEmail("asha@example.com")).thenReturn(Optional.of(user));

        service.requestReset("Asha@Example.com");

        ArgumentCaptor<PasswordResetToken> saved = ArgumentCaptor.forClass(PasswordResetToken.class);
        verify(tokenRepository).save(saved.capture());
        ArgumentCaptor<String> link = ArgumentCaptor.forClass(String.class);
        verify(mailService).sendPasswordReset(eq("asha@example.com"), eq("Asha Rao"), link.capture(), eq(30L));

        String prefix = "https://app.example.com/reset-password?token=";
        assertTrue(link.getValue().startsWith(prefix));
        String rawToken = link.getValue().substring(prefix.length());

        assertFalse(saved.getValue().getTokenHash().contains(rawToken), "the raw token must not be stored");
        assertEquals(TokenHashUtil.sha256Hex(rawToken), saved.getValue().getTokenHash());
        assertTrue(saved.getValue().getExpiresAt().isAfter(LocalDateTime.now(ZoneOffset.UTC)));
        verify(tokenRepository).invalidateAllForUser(any());
    }

    @Test
    void validTokenChangesPasswordAndSignsOutEverywhere() {
        PasswordResetToken token = tokenFor("good-token", LocalDateTime.now(ZoneOffset.UTC).plusMinutes(10), false);
        when(tokenRepository.findByTokenHash(TokenHashUtil.sha256Hex("good-token"))).thenReturn(Optional.of(token));

        service.resetPassword(new ResetPasswordRequest("good-token", "NewPassw0rd", "NewPassw0rd"));

        assertTrue(encoder.matches("NewPassw0rd", user.getPasswordHash()));
        assertTrue(token.isUsed());
        verify(userRepository).save(user);
        verify(refreshTokenRepository).revokeAllForUser(any());
    }

    @Test
    void expiredUsedOrUnknownTokensAreRejected() {
        PasswordResetToken expired = tokenFor("old", LocalDateTime.now(ZoneOffset.UTC).minusMinutes(1), false);
        PasswordResetToken used = tokenFor("used", LocalDateTime.now(ZoneOffset.UTC).plusMinutes(10), true);
        when(tokenRepository.findByTokenHash(TokenHashUtil.sha256Hex("old"))).thenReturn(Optional.of(expired));
        when(tokenRepository.findByTokenHash(TokenHashUtil.sha256Hex("used"))).thenReturn(Optional.of(used));
        when(tokenRepository.findByTokenHash(TokenHashUtil.sha256Hex("unknown"))).thenReturn(Optional.empty());

        for (String raw : new String[]{"old", "used", "unknown"}) {
            BadRequestException ex = assertThrows(BadRequestException.class,
                    () -> service.resetPassword(new ResetPasswordRequest(raw, "NewPassw0rd", "NewPassw0rd")));
            assertEquals(PasswordResetService.INVALID_LINK, ex.getMessage());
        }
        verify(userRepository, never()).save(any());
    }

    @Test
    void mismatchedPasswordsAreRejectedBeforeTheTokenIsChecked() {
        assertThrows(BadRequestException.class,
                () -> service.resetPassword(new ResetPasswordRequest("t", "NewPassw0rd", "Different1")));
        verify(tokenRepository, never()).findByTokenHash(any());
    }
}
