package com.decisionhub.controller;

import com.decisionhub.exception.BadRequestException;
import com.decisionhub.exception.GlobalExceptionHandler;
import com.decisionhub.service.AuthService;
import com.decisionhub.service.PasswordResetService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AuthControllerPasswordResetTest {

    private PasswordResetService resetService;
    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        resetService = mock(PasswordResetService.class);
        mvc = MockMvcBuilders
                .standaloneSetup(new AuthController(mock(AuthService.class), resetService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void forgotPasswordAlwaysAnswersTheSameMessage() throws Exception {
        mvc.perform(post("/api/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"asha@example.com\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("If an account exists for that email, a reset link has been sent."));
        verify(resetService).requestReset("asha@example.com");
    }

    @Test
    void forgotPasswordRejectsABadEmail() throws Exception {
        mvc.perform(post("/api/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"not-an-email\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void resetPasswordWorksWithAGoodRequest() throws Exception {
        mvc.perform(post("/api/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"abc\",\"newPassword\":\"NewPassw0rd\",\"confirmPassword\":\"NewPassw0rd\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    void resetPasswordShowsTheErrorForABadLink() throws Exception {
        doThrow(new BadRequestException("This reset link is invalid or has expired. Please request a new one."))
                .when(resetService).resetPassword(any());

        mvc.perform(post("/api/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"abc\",\"newPassword\":\"NewPassw0rd\",\"confirmPassword\":\"NewPassw0rd\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    void resetPasswordRejectsAWeakPassword() throws Exception {
        mvc.perform(post("/api/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"abc\",\"newPassword\":\"weak\",\"confirmPassword\":\"weak\"}"))
                .andExpect(status().isBadRequest());
    }
}
