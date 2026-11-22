package com.decisionhub.service;

import com.decisionhub.exception.UnauthorizedException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Set;

/**
 * Checks a Google ID token by asking Google itself (the tokeninfo endpoint).
 * Google confirms the signature and the expiry; we confirm the token was issued for OUR client id
 * and that the email is verified.
 */
@Component
public class GoogleTokenVerifier {

    /** What we need from Google about the person. */
    public record GoogleProfile(String subject, String email, String fullName) {
    }

    private static final String TOKEN_INFO_URL = "https://oauth2.googleapis.com/tokeninfo?id_token=";
    private static final Set<String> VALID_ISSUERS = Set.of("accounts.google.com", "https://accounts.google.com");

    private final String clientId;
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();

    public GoogleTokenVerifier(@Value("${app.google.client-id:}") String clientId) {
        this.clientId = clientId == null ? "" : clientId.trim();
    }

    public GoogleProfile verify(String idToken) {
        if (clientId.isEmpty()) {
            throw new UnauthorizedException("Google sign-in is not configured on the server (GOOGLE_CLIENT_ID is missing)");
        }

        JsonNode claims;
        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(TOKEN_INFO_URL + URLEncoder.encode(idToken, StandardCharsets.UTF_8)))
                    .timeout(Duration.ofSeconds(10))
                    .GET()
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                throw new UnauthorizedException("Invalid Google token");
            }
            claims = objectMapper.readTree(response.body());
        } catch (UnauthorizedException ex) {
            throw ex;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new UnauthorizedException("Could not verify the Google token");
        } catch (Exception ex) {
            throw new UnauthorizedException("Could not verify the Google token");
        }

        if (!clientId.equals(claims.path("aud").asText())) {
            throw new UnauthorizedException("This Google token was not issued for DecisionHub");
        }
        if (!VALID_ISSUERS.contains(claims.path("iss").asText())) {
            throw new UnauthorizedException("Invalid Google token issuer");
        }
        if (!"true".equalsIgnoreCase(claims.path("email_verified").asText())) {
            throw new UnauthorizedException("Your Google email is not verified");
        }

        String email = claims.path("email").asText("").trim().toLowerCase();
        if (email.isEmpty()) {
            throw new UnauthorizedException("Google did not return an email address");
        }
        String name = claims.path("name").asText("").trim();
        if (name.isEmpty()) {
            name = email.substring(0, email.indexOf('@'));
        }
        return new GoogleProfile(claims.path("sub").asText(), email, name);
    }
}
