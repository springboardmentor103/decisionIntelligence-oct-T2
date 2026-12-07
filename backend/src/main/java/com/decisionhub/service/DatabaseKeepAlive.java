package com.decisionhub.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

/**
 * Neon puts an idle database to sleep after a few minutes, and the first request afterwards
 * (often the login) then waits seconds for it to wake up. A tiny "SELECT 1" every few minutes
 * keeps it awake while the backend is running. Turn it off with DB_KEEPALIVE=false.
 */
@Service
public class DatabaseKeepAlive {

    private static final Logger log = LoggerFactory.getLogger(DatabaseKeepAlive.class);

    private final JdbcTemplate jdbcTemplate;
    private final boolean enabled;

    public DatabaseKeepAlive(JdbcTemplate jdbcTemplate, @Value("${app.db-keepalive:true}") boolean enabled) {
        this.jdbcTemplate = jdbcTemplate;
        this.enabled = enabled;
    }

    @Scheduled(fixedDelay = 240_000L, initialDelay = 30_000L)
    public void ping() {
        if (!enabled) {
            return;
        }
        try {
            jdbcTemplate.queryForObject("SELECT 1", Integer.class);
        } catch (Exception e) {
            log.debug("Database keep-alive failed: {}", e.getMessage());
        }
    }
}
