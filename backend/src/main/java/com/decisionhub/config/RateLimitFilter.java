package com.decisionhub.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Protects the sign-in related endpoints against password guessing and spam: one IP address may call
 * them only a limited number of times per window. Extra calls get "429 Too Many Requests".
 * The counters live in memory, which is enough for a single backend instance.
 */
public class RateLimitFilter extends OncePerRequestFilter {

    private static final Set<String> LIMITED_PATHS = Set.of(
            "/api/auth/login",
            "/api/auth/register",
            "/api/auth/google",
            "/api/auth/forgot-password",
            "/api/auth/reset-password");

    private static final int CLEANUP_THRESHOLD = 10_000;

    private final int maxRequests;
    private final long windowMillis;
    private final Map<String, Window> windows = new ConcurrentHashMap<>();

    public RateLimitFilter(int maxRequests, Duration window) {
        this.maxRequests = maxRequests;
        this.windowMillis = window.toMillis();
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !"POST".equals(request.getMethod()) || !LIMITED_PATHS.contains(request.getRequestURI());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        if (tryAcquire(request.getRemoteAddr(), System.currentTimeMillis())) {
            filterChain.doFilter(request, response);
            return;
        }
        response.setStatus(429);
        response.setHeader("Retry-After", String.valueOf(Math.max(1, windowMillis / 1000)));
        response.setContentType("application/json");
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.getWriter().write(
                "{\"success\":false,\"message\":\"Too many attempts. Please wait a minute and try again.\",\"data\":null}");
    }

    /** Counts one call for this key and says whether it is still within the limit. */
    boolean tryAcquire(String key, long nowMillis) {
        if (windows.size() > CLEANUP_THRESHOLD) {
            windows.entrySet().removeIf(e -> nowMillis - e.getValue().start >= windowMillis);
        }
        boolean[] allowed = new boolean[1];
        windows.compute(key, (k, window) -> {
            Window current = window;
            if (current == null || nowMillis - current.start >= windowMillis) {
                current = new Window(nowMillis);
            }
            current.count++;
            allowed[0] = current.count <= maxRequests;
            return current;
        });
        return allowed[0];
    }

    private static final class Window {
        private final long start;
        private int count;

        private Window(long start) {
            this.start = start;
        }
    }
}
