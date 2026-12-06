package com.decisionhub.service;

import com.decisionhub.dto.ChangePasswordRequest;
import com.decisionhub.entity.User;
import com.decisionhub.exception.BadRequestException;
import com.decisionhub.repository.RefreshTokenRepository;
import com.decisionhub.repository.UserProfileRepository;
import com.decisionhub.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class UserServicePasswordTest {

    private final PasswordEncoder encoder = new BCryptPasswordEncoder(4);
    private UserRepository userRepository;
    private RefreshTokenRepository refreshTokenRepository;
    private UserService service;
    private User user;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        refreshTokenRepository = mock(RefreshTokenRepository.class);
        service = new UserService(userRepository, mock(UserProfileRepository.class), encoder, refreshTokenRepository);

        user = new User();
        user.setEmail("asha@example.com");
        user.setPasswordHash(encoder.encode("OldPassw0rd"));
        when(userRepository.findByEmail("asha@example.com")).thenReturn(Optional.of(user));
    }

    @Test
    void changesPasswordWhenCurrentOneIsCorrect() {
        service.changePassword("asha@example.com", new ChangePasswordRequest("OldPassw0rd", "NewPassw0rd", "NewPassw0rd"));

        assertTrue(encoder.matches("NewPassw0rd", user.getPasswordHash()));
        verify(userRepository).save(user);
        verify(refreshTokenRepository).revokeAllForUser(any());
    }

    @Test
    void wrongCurrentPasswordIsRejected() {
        BadRequestException ex = assertThrows(BadRequestException.class, () -> service.changePassword(
                "asha@example.com", new ChangePasswordRequest("WrongPassw0rd", "NewPassw0rd", "NewPassw0rd")));
        assertEquals("Current password is incorrect", ex.getMessage());
        verify(userRepository, never()).save(any());
    }

    @Test
    void newPasswordMustMatchConfirmationAndDifferFromOld() {
        assertThrows(BadRequestException.class, () -> service.changePassword(
                "asha@example.com", new ChangePasswordRequest("OldPassw0rd", "NewPassw0rd", "Different1")));
        assertThrows(BadRequestException.class, () -> service.changePassword(
                "asha@example.com", new ChangePasswordRequest("OldPassw0rd", "OldPassw0rd", "OldPassw0rd")));
        verify(userRepository, never()).save(any());
    }

    @Test
    void googleOnlyAccountsHaveNoPasswordToChange() {
        user.setPasswordHash(null);
        assertThrows(BadRequestException.class, () -> service.changePassword(
                "asha@example.com", new ChangePasswordRequest("anything", "NewPassw0rd", "NewPassw0rd")));
    }
}
