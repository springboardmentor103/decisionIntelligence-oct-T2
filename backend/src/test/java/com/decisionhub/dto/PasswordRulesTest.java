package com.decisionhub.dto;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Checks the validation rules on the request bodies (no Spring or database needed). */
class PasswordRulesTest {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    private boolean validRegister(String password) {
        return validator.validate(new RegisterRequest("Asha Rao", "asha@example.com", password, password)).isEmpty();
    }

    private boolean validReset(String newPassword) {
        return validator.validate(new ResetPasswordRequest("some-token", newPassword, newPassword)).isEmpty();
    }

    @Test
    void acceptsStrongPasswords() {
        assertTrue(validRegister("Passw0rdOK"));
        assertTrue(validReset("Passw0rdOK"));
        assertTrue(validator.validate(new ChangePasswordRequest("Old1password", "NewPassw0rd", "NewPassw0rd")).isEmpty());
    }

    @Test
    void rejectsWeakPasswords() {
        for (String weak : new String[]{"short1A", "alllowercase1", "ALLUPPERCASE1", "NoDigitsHere", ""}) {
            assertFalse(validRegister(weak), "register should reject: " + weak);
            assertFalse(validReset(weak), "reset should reject: " + weak);
            assertFalse(validator.validate(new ChangePasswordRequest("Old1password", weak, weak)).isEmpty(),
                    "change should reject: " + weak);
        }
    }

    @Test
    void rejectsPasswordLongerThan72Characters() {
        assertFalse(validRegister("Aa1" + "x".repeat(70)));
    }

    @Test
    void forgotPasswordNeedsAValidEmail() {
        assertTrue(validator.validate(new ForgotPasswordRequest("asha@example.com")).isEmpty());
        assertFalse(validator.validate(new ForgotPasswordRequest("not-an-email")).isEmpty());
        assertFalse(validator.validate(new ForgotPasswordRequest("")).isEmpty());
    }

    @Test
    void resetNeedsAToken() {
        assertFalse(validator.validate(new ResetPasswordRequest("", "Passw0rdOK", "Passw0rdOK")).isEmpty());
    }
}
