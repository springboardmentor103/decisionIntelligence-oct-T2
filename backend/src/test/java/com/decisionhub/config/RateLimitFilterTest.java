package com.decisionhub.config;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.time.Duration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RateLimitFilterTest {

    private MockHttpServletResponse call(RateLimitFilter filter, String method, String path, String ip) throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest(method, path);
        request.setRemoteAddr(ip);
        MockHttpServletResponse response = new MockHttpServletResponse();
        filter.doFilter(request, response, new MockFilterChain());
        return response;
    }

    @Test
    void allowsUpToTheLimitThenBlocks() {
        RateLimitFilter filter = new RateLimitFilter(3, Duration.ofMinutes(1));
        assertTrue(filter.tryAcquire("1.1.1.1", 1_000));
        assertTrue(filter.tryAcquire("1.1.1.1", 1_001));
        assertTrue(filter.tryAcquire("1.1.1.1", 1_002));
        assertFalse(filter.tryAcquire("1.1.1.1", 1_003));
    }

    @Test
    void countsEachAddressSeparately() {
        RateLimitFilter filter = new RateLimitFilter(1, Duration.ofMinutes(1));
        assertTrue(filter.tryAcquire("1.1.1.1", 1_000));
        assertFalse(filter.tryAcquire("1.1.1.1", 1_001));
        assertTrue(filter.tryAcquire("2.2.2.2", 1_001));
    }

    @Test
    void startsFreshAfterTheWindow() {
        RateLimitFilter filter = new RateLimitFilter(1, Duration.ofMinutes(1));
        assertTrue(filter.tryAcquire("1.1.1.1", 0));
        assertFalse(filter.tryAcquire("1.1.1.1", 30_000));
        assertTrue(filter.tryAcquire("1.1.1.1", 61_000));
    }

    @Test
    void loginIsAnswered429WhenTooManyAttempts() throws Exception {
        RateLimitFilter filter = new RateLimitFilter(2, Duration.ofMinutes(1));
        assertEquals(200, call(filter, "POST", "/api/auth/login", "9.9.9.9").getStatus());
        assertEquals(200, call(filter, "POST", "/api/auth/login", "9.9.9.9").getStatus());

        MockHttpServletResponse blocked = call(filter, "POST", "/api/auth/login", "9.9.9.9");
        assertEquals(429, blocked.getStatus());
        assertTrue(blocked.getContentAsString().contains("Too many attempts"));
        assertEquals("60", blocked.getHeader("Retry-After"));
    }

    @Test
    void otherEndpointsAndMethodsAreNeverLimited() throws Exception {
        RateLimitFilter filter = new RateLimitFilter(1, Duration.ofMinutes(1));
        for (int i = 0; i < 5; i++) {
            assertEquals(200, call(filter, "GET", "/api/decisions", "9.9.9.9").getStatus());
            assertEquals(200, call(filter, "GET", "/api/auth/login", "9.9.9.9").getStatus());
            assertEquals(200, call(filter, "POST", "/api/polls", "9.9.9.9").getStatus());
        }
    }
}
