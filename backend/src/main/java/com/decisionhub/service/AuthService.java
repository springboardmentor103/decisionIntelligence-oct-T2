package com.decisionhub.service;

import com.decisionhub.dto.AuthResponse;
import com.decisionhub.dto.LoginRequest;
import com.decisionhub.dto.RegisterRequest;
import com.decisionhub.entity.RefreshToken;
import com.decisionhub.entity.Role;
import com.decisionhub.entity.User;
import com.decisionhub.entity.UserProfile;
import com.decisionhub.enums.RoleName;
import com.decisionhub.exception.BadRequestException;
import com.decisionhub.exception.ConflictException;
import com.decisionhub.exception.UnauthorizedException;
import com.decisionhub.mapper.UserMapper;
import com.decisionhub.repository.RefreshTokenRepository;
import com.decisionhub.repository.RoleRepository;
import com.decisionhub.repository.UserProfileRepository;
import com.decisionhub.repository.UserRepository;
import com.decisionhub.security.JwtService;
import com.decisionhub.util.TokenHashUtil;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.List;

/** Registration, login, token refresh and logout. */
@Service
public class AuthService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final UserProfileRepository userProfileRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final GoogleTokenVerifier googleTokenVerifier;
    private final long refreshTokenDays;

    public AuthService(UserRepository userRepository,
                       RoleRepository roleRepository,
                       UserProfileRepository userProfileRepository,
                       RefreshTokenRepository refreshTokenRepository,
                       PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager,
                       JwtService jwtService,
                       GoogleTokenVerifier googleTokenVerifier,
                       @Value("${app.jwt.refresh-token-days}") long refreshTokenDays) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.userProfileRepository = userProfileRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.googleTokenVerifier = googleTokenVerifier;
        this.refreshTokenDays = refreshTokenDays;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (!request.password().equals(request.confirmPassword())) {
            throw new BadRequestException("Passwords do not match");
        }

        String email = normalizeEmail(request.email());
        if (userRepository.existsByEmail(email)) {
            throw new ConflictException("An account with this email already exists");
        }

        Role userRole = roleRepository.findByName(RoleName.USER)
                .orElseThrow(() -> new IllegalStateException("Role USER is missing. Check that Flyway migration V2 ran."));

        User user = new User();
        user.setEmail(email);
        user.setFullName(request.fullName().trim());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setAuthProvider("LOCAL");
        user.getRoles().add(userRole);
        User saved = userRepository.save(user);

        userProfileRepository.save(new UserProfile(saved.getId()));

        return buildAuthResponse(saved);
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        String email = normalizeEmail(request.email());
        // One database lookup and one password check (the old route loaded the user twice).
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));
        if (!user.isEnabled()
                || user.getPasswordHash() == null
                || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid email or password");
        }
        return buildAuthResponse(user);
    }

    /**
     * "Continue with Google": signs the person in, or creates the account the first time.
     * The same email always maps to the same account, so a person who registered with a password
     * and later uses Google lands in the same account.
     */
    @Transactional
    public AuthResponse loginWithGoogle(String idToken) {
        GoogleTokenVerifier.GoogleProfile google = googleTokenVerifier.verify(idToken);

        User user = userRepository.findByEmail(google.email()).orElse(null);
        if (user == null) {
            Role userRole = roleRepository.findByName(RoleName.USER)
                    .orElseThrow(() -> new IllegalStateException("Role USER is missing. Check that Flyway migration V2 ran."));

            user = new User();
            user.setEmail(google.email());
            user.setFullName(google.fullName());
            user.setPasswordHash(null); // Google accounts have no password
            user.setAuthProvider("GOOGLE");
            user.setProviderId(google.subject());
            user.getRoles().add(userRole);
            user = userRepository.save(user);
            userProfileRepository.save(new UserProfile(user.getId()));
        } else {
            if (!user.isEnabled()) {
                throw new UnauthorizedException("Account is disabled");
            }
            if (user.getProviderId() == null) {
                user.setProviderId(google.subject());
                userRepository.save(user);
            }
        }
        return buildAuthResponse(user);
    }

    /** Exchanges a valid refresh token for a new access token and a new refresh token. */
    @Transactional
    public AuthResponse refresh(String rawRefreshToken) {
        RefreshToken stored = refreshTokenRepository.findByTokenHash(TokenHashUtil.sha256Hex(rawRefreshToken))
                .orElseThrow(() -> new UnauthorizedException("Invalid refresh token"));

        if (stored.isRevoked() || stored.getExpiresAt().isBefore(LocalDateTime.now(ZoneOffset.UTC))) {
            throw new UnauthorizedException("Refresh token expired or revoked");
        }

        User user = stored.getUser();
        if (!user.isEnabled()) {
            throw new UnauthorizedException("Account is disabled");
        }

        stored.setRevoked(true);
        refreshTokenRepository.save(stored);

        return buildAuthResponse(user);
    }

    /** Revokes the refresh token. Safe to call twice or with an unknown token. */
    @Transactional
    public void logout(String rawRefreshToken) {
        refreshTokenRepository.findByTokenHash(TokenHashUtil.sha256Hex(rawRefreshToken)).ifPresent(token -> {
            token.setRevoked(true);
            refreshTokenRepository.save(token);
        });
    }

    private AuthResponse buildAuthResponse(User user) {
        List<String> roles = user.getRoles().stream().map(role -> role.getName().name()).toList();
        String accessToken = jwtService.generateAccessToken(user.getEmail(), roles);
        String refreshToken = createRefreshToken(user);
        UserProfile profile = userProfileRepository.findById(user.getId()).orElse(null);

        return new AuthResponse(
                accessToken,
                refreshToken,
                "Bearer",
                jwtService.getAccessTokenSeconds(),
                UserMapper.toResponse(user, profile));
    }

    private String createRefreshToken(User user) {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        RefreshToken entity = new RefreshToken();
        entity.setUser(user);
        entity.setTokenHash(TokenHashUtil.sha256Hex(rawToken));
        entity.setExpiresAt(LocalDateTime.now(ZoneOffset.UTC).plusDays(refreshTokenDays));
        refreshTokenRepository.save(entity);

        return rawToken;
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase();
    }
}
