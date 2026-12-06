package com.decisionhub.service;

import com.decisionhub.dto.ResetPasswordRequest;
import com.decisionhub.entity.PasswordResetToken;
import com.decisionhub.entity.User;
import com.decisionhub.exception.BadRequestException;
import com.decisionhub.repository.PasswordResetTokenRepository;
import com.decisionhub.repository.RefreshTokenRepository;
import com.decisionhub.repository.UserRepository;
import com.decisionhub.util.TokenHashUtil;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.Optional;

/** "Forgot password": emails a one-time link, then lets the person choose a new password with it. */
@Service
public class PasswordResetService {

    static final String INVALID_LINK = "This reset link is invalid or has expired. Please request a new one.";

    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final MailService mailService;
    private final String frontendUrl;
    private final long validMinutes;

    public PasswordResetService(UserRepository userRepository,
                                PasswordResetTokenRepository tokenRepository,
                                RefreshTokenRepository refreshTokenRepository,
                                PasswordEncoder passwordEncoder,
                                MailService mailService,
                                @Value("${app.frontend-url:http://localhost:5173}") String frontendUrl,
                                @Value("${app.password-reset-minutes:30}") long validMinutes) {
        this.userRepository = userRepository;
        this.tokenRepository = tokenRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.mailService = mailService;
        this.frontendUrl = frontendUrl.endsWith("/") ? frontendUrl.substring(0, frontendUrl.length() - 1) : frontendUrl;
        this.validMinutes = validMinutes;
    }

    /** Always finishes quietly, so nobody can use this to find out which emails have an account. */
    @Transactional
    public void requestReset(String rawEmail) {
        String email = rawEmail.trim().toLowerCase();
        Optional<User> found = userRepository.findByEmail(email);
        if (found.isEmpty() || !found.get().isEnabled()) {
            return;
        }
        User user = found.get();

        tokenRepository.invalidateAllForUser(user.getId());

        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        PasswordResetToken token = new PasswordResetToken();
        token.setUser(user);
        token.setTokenHash(TokenHashUtil.sha256Hex(rawToken));
        token.setExpiresAt(LocalDateTime.now(ZoneOffset.UTC).plusMinutes(validMinutes));
        tokenRepository.save(token);

        String link = frontendUrl + "/reset-password?token=" + rawToken;
        mailService.sendPasswordReset(user.getEmail(), user.getFullName(), link, validMinutes);
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        if (!request.newPassword().equals(request.confirmPassword())) {
            throw new BadRequestException("New passwords do not match");
        }

        PasswordResetToken token = tokenRepository.findByTokenHash(TokenHashUtil.sha256Hex(request.token().trim()))
                .orElseThrow(() -> new BadRequestException(INVALID_LINK));
        if (token.isUsed() || token.getExpiresAt().isBefore(LocalDateTime.now(ZoneOffset.UTC))) {
            throw new BadRequestException(INVALID_LINK);
        }

        User user = token.getUser();
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);

        token.setUsed(true);
        tokenRepository.save(token);

        // Signs the person out everywhere, in case someone else knew the old password.
        refreshTokenRepository.revokeAllForUser(user.getId());
    }
}
