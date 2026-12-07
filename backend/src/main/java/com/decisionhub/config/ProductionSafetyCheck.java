package com.decisionhub.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import jakarta.annotation.PostConstruct;

/** In production the app refuses to start with the development JWT secret, so a real secret is never forgotten. */
@Component
@Profile("prod")
public class ProductionSafetyCheck {

    private final String jwtSecret;

    public ProductionSafetyCheck(@Value("${app.jwt.secret}") String jwtSecret) {
        this.jwtSecret = jwtSecret;
    }

    @PostConstruct
    void check() {
        if (jwtSecret.startsWith("dev-only")) {
            throw new IllegalStateException("Set a real JWT_SECRET (at least 32 random characters) for production");
        }
    }
}
