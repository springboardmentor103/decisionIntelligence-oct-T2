package com.decisionhub.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

/**
 * Sends the emails of the platform. When no mail server is configured (SPRING_MAIL_HOST is not set)
 * nothing is sent; in development the reset link is written to the log instead, so the flow can still be tried.
 */
@Service
public class MailService {

    private static final Logger log = LoggerFactory.getLogger(MailService.class);

    private final ObjectProvider<JavaMailSender> senderProvider;
    private final String from;
    private final boolean logLinks;

    public MailService(ObjectProvider<JavaMailSender> senderProvider,
                       @Value("${app.mail.from:no-reply@decisionhub.local}") String from,
                       @Value("${app.mail.log-links:true}") boolean logLinks) {
        this.senderProvider = senderProvider;
        this.from = from;
        this.logLinks = logLinks;
    }

    public void sendInvitation(String to, String inviterName, String what, String link) {
        JavaMailSender sender = senderProvider.getIfAvailable();
        if (sender == null) {
            log.info("Mail is not configured, so the invitation email for {} was not sent", to);
            return;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(from);
            message.setTo(to);
            message.setSubject(inviterName + " invited you on DecisionHub");
            message.setText(inviterName + " invited you to " + what + ".\n\nOpen DecisionHub (log in or sign up with this email):\n"
                    + link + "\n\nDecisionHub");
            sender.send(message);
        } catch (Exception e) {
            log.error("Could not send the invitation email to {}: {}", to, e.getMessage());
        }
    }

    public void sendPasswordReset(String to, String name, String link, long validMinutes) {
        JavaMailSender sender = senderProvider.getIfAvailable();
        if (sender == null) {
            if (logLinks) {
                log.warn("Mail is not configured. Password reset link for {}: {}", to, link);
            } else {
                log.warn("Mail is not configured, so the password reset email for {} was not sent", to);
            }
            return;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(from);
            message.setTo(to);
            message.setSubject("Reset your DecisionHub password");
            message.setText("Hi " + (name == null || name.isBlank() ? "there" : name) + ",\n\n"
                    + "We received a request to reset your DecisionHub password.\n"
                    + "Open this link to choose a new one (valid for " + validMinutes + " minutes):\n\n"
                    + link + "\n\n"
                    + "If you did not ask for this, you can ignore this email. Your password stays the same.\n\n"
                    + "DecisionHub");
            sender.send(message);
        } catch (Exception e) {
            // Never reveal to the caller whether the email exists or the mail server failed.
            log.error("Could not send the password reset email to {}: {}", to, e.getMessage());
        }
    }
}
